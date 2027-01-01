import { randomUUID } from 'crypto';
import type { Response as SupertestResponse } from 'supertest';

import type { IByoyomiTimer, IMainTimeGrant } from '../../../server/game/core/actionTimer/IByoyomiTimer';
import type { CardPool, MatchmakingCompetitivenessPreference, RematchMode, SwuGameFormat } from '../../../server/game/core/Constants';
import { GamesToWinMode } from '../../../server/game/core/Constants';
import type { PhaseName, PlayerOptionSetting, UndoRequestAnswer } from '../../../server/game/core/Constants';
import { SnapshotType } from '../../../server/game/core/Constants';
import type { IButton, IStatefulPromptResults } from '../../../server/game/core/gameSteps/PromptInterfaces';
import type { PlayerPromptState } from '../../../server/game/core/PlayerPromptState';
import type { IAvailableSnapshotsState, IGetSnapshotSettings, IPhaseSnapshotSettings, IQuickSnapshotSettings } from '../../../server/game/core/snapshot/SnapshotInterfaces';
import type { PlayerReportType } from '../../../server/game/Interfaces';
import type { IQueueMatchmakingStatus } from '../../../server/gamenode/MatchmakingRules';
import type { IUserProfileDataEntity } from '../../../server/services/DynamoDBInterfaces';
import type { ISwuDbFormatDecklist } from '../../../server/utils/deck/DeckInterfaces';
import { DecklistSection } from '../../../server/utils/deck/DeckInterfaces';
import { mintSessionToken, sessionCookie, signInClaims } from './AuthTokens';
import type { IChatEntry } from './ChatEntries';
import { toChatEntries } from './ChatEntries';
import type { ISeededAccount } from './FakeDynamoDbService';
import { FakeIoSocket } from './FakeIoSocket';
import type { RouteMethod } from './RouteRecorder';
import type { ITestUserPayload, ServerTestHarness } from './ServerTestHarness';
import { isSuccessfulSocketAuth } from '../../../server/gamenode/GameServer';
import type { IBestOfThreeClientWinHistory, IClientWinHistory } from '../../../server/gamenode/Lobby';
import type { ICommandRejection, LobbySettingKeys } from '../../../server/gamenode/SocketCommands';
import { commandRejectedEvent, GameCommand, LobbyCommand } from '../../../server/gamenode/SocketCommands';
import type { ISpectatorSeat } from '../../../server/gamenode/SpectatorView';
import { SpectatorView } from '../../../server/gamenode/SpectatorView';
import { AnonymousUser } from '../../../server/utils/user/User';

/** Options for {@link TestClient.create}. */
export interface ITestClientOptions {

    /** Only for authenticated clients: the server derives an anonymous user's name from their id. */
    username?: string;

    /**
     * If true, this client signs in with a signed JWT, like a logged-in real client. It presents only
     * that token: the server finds the account from it, so the harness needs its database (there by
     * default, gone with `{ database: false }`). The server keeps the profile once it has read it, so
     * seed what it owns (`profile`, or the `account`'s) before this client's first signed-in request.
     */
    authenticated?: boolean;

    /**
     * The seeded account (`harness.db.seedAccount()`) this client signs in as. The client takes the
     * account's id and username. When omitted, an authenticated client gets a new account.
     */
    account?: ISeededAccount;

    /** Extra profile fields (e.g. `preferences`, `moderation`) for the account created for an authenticated client without an `account`. */
    profile?: Partial<IUserProfileDataEntity>;

    /**
     * Only for anonymous clients: the Card Language saved in their browser, which they send when they connect. A
     * logged-in client's is in its account (`profile.preferences.gameOptions.cardLanguage`). Not typed as a
     * `CardLanguage`, since what is saved in a browser could be anything.
     */
    cardLanguage?: string;
}

/** Options for {@link TestClient.connectAsync}. */
export interface IConnectOptions {

    /** Joins via a lobby link, matching `query.lobby` in the real client - omit to connect without one. */
    lobbyId?: string;

    /**
     * Presents this `lobby` field in the handshake query exactly as given, in place of the one the real client builds from
     * `lobbyId`; null leaves the field out. For a malformed handshake.
     */
    lobby?: string | null;
    spectator?: boolean;

    /** Presents this token in the handshake instead of the client's own. For a bad-credential scenario. */
    token?: string;

    /**
     * Presents this `user` in the handshake query instead of the client's own: an object is sent as JSON, as
     * the real client sends it, and a string exactly as given, for a malformed query.
     */
    user?: Record<string, unknown> | string;
}

/** Result of {@link TestClient.attemptConnectAsync}. */
export type IConnectResult =
  | { connected: true }
  | { connected: false; errorMessage: string };

/**
 * A button on a player's prompt as the server sends it: an `IButton`, with the two fields `UiPrompt` adds before sending
 * (the command the client sends back, `menuButton` unless the button names another, and its prompt's uuid). Its `arg` is
 * not always the string `IButton` says: the initiative choice sends a number.
 */
export type IPromptButton = IButton & { command: string; uuid: string };

/** A player's prompt as the server sends it (`PlayerPromptState.getState`), with its buttons as sent. */
export type IPromptState = Omit<ReturnType<PlayerPromptState['getState']>, 'buttons' | 'perCardButtons'> & {
    buttons: IPromptButton[];
    perCardButtons: IPromptButton[];
};

/**
 * The parts of a card a spec reads (in a player's hand, and for {@link TestClient.cardNamed} in play too), as the game state
 * carries it. Production has no type to take this from: `Card.getSummary` returns `any`.
 */
export interface IHandCard {

    /** What {@link TestClient.clickCardAsync} takes. */
    uuid: string;
    name: string;

    /** Whether the player has the card selected in the prompt they are answering, where it can be selected. */
    selected?: boolean;
}

/**
 * A player's action timer as a client is sent it, under the timer's own names (`IByoyomiTimer`): the fields forceteki-client
 * shows (`GameTimer`, `TimerWarningIcon`). The game state calls `isRunning` `timerIsRunning`. A paused timer still shows
 * the turn time it has left.
 */
export type IActionTimerView = Pick<IByoyomiTimer, 'turnTimeRemainingSeconds' | 'mainTimeRemainingSeconds' | 'timeRemainingStatus' | 'isRunning'>;

/**
 * Type guard for {@link IConnectResult}. See `GameServer.isSuccessfulSocketAuth` for why a predicate
 * is used here instead of `if (result.connected)`.
 */
function isConnectionRejected(result: IConnectResult): result is { connected: false; errorMessage: string } {
    return !result.connected;
}

/**
 * A simulated frontend client for one user, anonymous or authenticated.
 *
 * Mirrors the real client's two-step connection flow: HTTP calls to create/find/join a lobby or
 * queue entry (via {@link ServerTestHarness.api}), then a socket connection carrying the same
 * handshake query/auth the real client builds in `Game.context.tsx`. The socket side runs over a
 * {@link FakeIoSocket}, driving the *real* `GameServer.authenticateSocketAsync` /
 * `handleSocketConnectionAsync` methods rather than a reimplementation of them.
 *
 * Every event the server emits to this client is recorded by the underlying `FakeIoSocket` and
 * readable via {@link lobbyState}, {@link gameState} and {@link receivedEvents} once connected.
 */
export class TestClient {
    private _socket: FakeIoSocket | null = null;
    private _previousSocket: FakeIoSocket | null = null;

    /** Whether this client last connected as a spectator, so it is sent the players by seat. */
    private connectedAsSpectator = false;

    private constructor(
        private readonly harness: ServerTestHarness,
        public readonly id: string,
        public readonly username: string,
        private readonly authToken: string | null,
        private readonly cardLanguage?: string
    ) {}

    public static create(harness: ServerTestHarness, id: string, options: ITestClientOptions = {}): TestClient {
        if (!options.authenticated) {
            if (options.username) {
                throw new Error('TestClient: an anonymous client cannot choose its username - the server derives it from the id');
            }
            return new TestClient(harness, id, AnonymousUser.usernameForId(id), null, options.cardLanguage);
        }
        if (options.cardLanguage != null) {
            throw new Error('TestClient: an authenticated client does not send its card language - the server reads it from the account\'s preferences');
        }

        const account = options.account ?? harness.db.seedAccount({ id, username: options.username, profile: options.profile });

        // the token is all a logged-in client presents: the server finds the account from its claims
        return new TestClient(harness, account.id, account.username, mintSessionToken(signInClaims(account)));
    }

    public get isAuthenticated(): boolean {
        return this.authToken !== null;
    }

    /** The socket this client is connected with. Throws if {@link connectAsync} has not succeeded yet. */
    public get socket(): FakeIoSocket {
        if (!this._socket) {
            throw new Error(`TestClient: user ${this.id} is not connected - call connectAsync() first`);
        }
        return this._socket;
    }

    public get isConnected(): boolean {
        return this._socket !== null && this._socket.connected;
    }

    /**
     * The socket this client used before its most recent {@link connectAsync} /
     * {@link attemptConnectAsync}, or `null` if it has never reconnected. Production disconnects a
     * stale socket on reconnect (`Lobby.checkUpdateSocket`); this lets a test confirm that actually
     * happened rather than just trusting it did, which matters for the Phase 5 multi-tab case too -
     * a reconnect and a second tab are the same thing server-side.
     */
    public get previousSocket(): FakeIoSocket | null {
        return this._previousSocket;
    }

    // ---- Identity payloads ----

    /** The bare `{ id, username }` an anonymous client sends over HTTP, which is all the real client's `getUserPayload` builds for one. */
    public userPayload(): ITestUserPayload {
        return { id: this.id, username: this.username };
    }

    /**
     * What this client adds to a request body or handshake query to identify itself: the bare `user`
     * payload for an anonymous client, nothing for a logged-in one, whose session token does it.
     */
    private identityFields(): { user?: ITestUserPayload } {
        return this.isAuthenticated ? {} : { user: this.userPayload() };
    }

    /** `Cookie` header carrying this client's NextAuth session token, for authenticated HTTP calls. */
    private authCookieHeader(): string | undefined {
        return this.authToken ? sessionCookie(this.authToken) : undefined;
    }

    private withAuthCookie(request: ReturnType<ServerTestHarness['api']['post']>): typeof request {
        const cookie = this.authCookieHeader();
        return cookie ? request.set('Cookie', cookie) : request;
    }

    // ---- HTTP flows (mirroring the real client's API calls) ----

    /**
     * Any API call with this client's credentials: its session cookie (if it has one) and, in the body,
     * its `user` payload alongside `body`. For routes the flows below do not cover.
     */
    public async requestAsync(method: RouteMethod, path: string, body: Record<string, unknown> = {}): Promise<SupertestResponse> {
        const request = this.withAuthCookie(this.harness.api[method](path));

        return method === 'get' ? await request : await request.send({ ...this.identityFields(), ...body });
    }

    public async createLobbyAsync(options: {
        lobbyName: string;
        deck: ISwuDbFormatDecklist;
        format: SwuGameFormat;
        cardPool: CardPool;
        gamesToWinMode: GamesToWinMode;
        isPrivate?: boolean;
    }): Promise<SupertestResponse> {
        return await this.withAuthCookie(this.harness.api.post('/api/create-lobby')).send({
            ...this.identityFields(),
            deck: options.deck,
            lobbyName: options.lobbyName,
            format: options.format,
            cardPool: options.cardPool,
            gamesToWinMode: options.gamesToWinMode,
            isPrivate: options.isPrivate ?? false,
        });
    }

    public async joinLobbyAsync(lobbyId: string): Promise<SupertestResponse> {
        return await this.withAuthCookie(this.harness.api.post('/api/join-lobby')).send({
            lobbyId,
            ...this.identityFields(),
        });
    }

    public async enterQueueAsync(options: {
        deck: ISwuDbFormatDecklist;
        format: SwuGameFormat;
        cardPool: CardPool;
        gamesToWinMode: GamesToWinMode;
        matchmakingCompetitivenessPreference?: MatchmakingCompetitivenessPreference;
    }): Promise<SupertestResponse> {
        return await this.withAuthCookie(this.harness.api.post('/api/enter-queue')).send({
            ...this.identityFields(),
            deck: options.deck,
            format: options.format,
            cardPool: options.cardPool,
            gamesToWinMode: options.gamesToWinMode,
            matchmakingCompetitivenessPreference: options.matchmakingCompetitivenessPreference,
        });
    }

    public async spectateGameAsync(lobbyId: string): Promise<SupertestResponse> {
        // the API's own body field is misleadingly named `gameId`, but it is actually the lobby id
        return await this.withAuthCookie(this.harness.api.post('/api/spectate-game')).send({
            gameId: lobbyId,
            ...this.identityFields(),
        });
    }

    public async changeDeckAsync(lobbyId: string, deck: ISwuDbFormatDecklist): Promise<SupertestResponse> {
        return await this.withAuthCookie(this.harness.api.post(`/api/lobby/${lobbyId}/change-deck`)).send({
            deck,
            ...this.identityFields(),
        });
    }

    /**
     * Saves preferences for the authenticated caller. Like the real client, a
     * logged-in client sends just the preferences and its session, so the server looks the account up.
     */
    public async savePreferencesAsync(preferences: Record<string, unknown>): Promise<SupertestResponse> {
        return await this.withAuthCookie(this.harness.api.put('/api/user/preferences')).send({
            preferences,
            ...this.identityFields(),
        });
    }

    /**
     * Saves a deck to the caller's account with the body the real client's `saveDeckToServer` sends: a deck
     * entity carrying a client-made id and the caller's id, wrapped around the deck itself.
     */
    public async saveDeckAsync(deck: Record<string, unknown>): Promise<SupertestResponse> {
        return await this.withAuthCookie(this.harness.api.post('/api/save-deck')).send({
            deck: { id: randomUUID(), userId: this.id, deck },
            ...this.identityFields(),
        });
    }

    /** Renames one of the caller's decks, as the real client's `updateDeckName` does. */
    public async renameDeckAsync(deckId: string, newName: string): Promise<SupertestResponse> {
        return await this.withAuthCookie(this.harness.api.put(`/api/get-deck/${deckId}/rename`)).send({
            newName,
            ...this.identityFields(),
        });
    }

    /**
     * Finds a public lobby via `/api/available-lobbies`, the same discovery endpoint the real
     * client's lobby browser uses. Returns `undefined` if no entry matches.
     */
    public async findAvailableLobbyAsync(predicate: (lobby: any) => boolean): Promise<any | undefined> {
        const response = await this.harness.api.get('/api/available-lobbies');
        const lobbies: any[] = response.body ?? [];
        return lobbies.find(predicate);
    }

    // ---- Socket connection ----

    /**
     * Connects this client's socket, throwing if authentication is rejected. Use
     * {@link attemptConnectAsync} instead when a rejection is the scenario under test.
     */
    public async connectAsync(options: IConnectOptions = {}): Promise<void> {
        const result = await this.attemptConnectAsync(options);
        if (isConnectionRejected(result)) {
            throw new Error(`TestClient: connection rejected for user ${this.id}: ${result.errorMessage}`);
        }
    }

    /**
     * Connects this client's socket, mirroring the handshake the real client builds in
     * `Game.context.tsx`: `query.user`, `query.lobby`, `query.spectator`, and `auth.token` when
     * authenticated. Runs the real `GameServer.authenticateSocketAsync` and
     * `handleSocketConnectionAsync` against a {@link FakeIoSocket} rather than a real connection.
     */
    public async attemptConnectAsync(options: IConnectOptions = {}): Promise<IConnectResult> {
        const token = options.token ?? this.authToken;
        const handshakeUser = options.user ?? (this.isAuthenticated ? undefined : { ...this.userPayload(), cardLanguage: this.cardLanguage });
        const lobbyField = options.lobby !== undefined ? options.lobby : JSON.stringify({ lobbyId: options.lobbyId ?? null });

        const fakeSocket = new FakeIoSocket({
            auth: token ? { token } : {},
            query: {
                ...(handshakeUser ? { user: typeof handshakeUser === 'string' ? handshakeUser : JSON.stringify(handshakeUser) } : {}),
                ...(lobbyField !== null ? { lobby: lobbyField } : {}),
                spectator: options.spectator ? 'true' : 'false',
            },
        });

        this.connectedAsSpectator = !!options.spectator;
        const authResult = await this.harness.server.authenticateSocketAsync(fakeSocket);
        if (!isSuccessfulSocketAuth(authResult)) {
            return { connected: false, errorMessage: authResult.errorMessage };
        }

        fakeSocket.data.user = authResult.user;
        this._previousSocket = this._socket;
        this._socket = fakeSocket;

        await this.harness.server.handleSocketConnectionAsync(fakeSocket);

        return { connected: true };
    }

    /**
     * Whether the server has this user down for nothing - no lobby seat, spectator seat or queue entry - found out
     * the way a client would: a socket connecting with no lobby link is refused with the server's catch-all error
     * (`Connection error, please try again`), where a user it still has down for something is routed there or told
     * something else.
     *
     * It connects a new socket to find out, which replaces this client's current one and, for a user who does have a
     * place, takes it up: seats them in their lobby, or puts their queue entry back in play. So use it as a spec's last
     * check. It also answers true for an anonymous client presenting a logged-in user's id, whom the server refuses
     * with the same error.
     */
    public async hasNoPlaceAsync(): Promise<boolean> {
        await this.connectAsync();
        return !this.isConnected && this.connectionErrors.length === 1 && this.connectionErrors[0] === 'Connection error, please try again';
    }

    // ---- Messaging (mirroring `sendMessage`/the `game`/`lobby` channels in `Game.context.tsx`) ----

    /**
     * Any command on the `lobby` channel, with exactly these arguments. Prefer the typed commands below,
     * which send what the real client sends; this is for a command or payload no real client would send.
     */
    public async sendLobbyMessageAsync(command: string, ...args: any[]): Promise<void> {
        await this.socket.simulateClientEmit('lobby', command, ...args);
    }

    /** Any command on the `game` channel, with exactly these arguments. See {@link sendLobbyMessageAsync}. */
    public async sendGameMessageAsync(command: string, ...args: any[]): Promise<void> {
        await this.socket.simulateClientEmit('game', command, ...args);
    }

    // ---- Lobby commands: one per `LobbyCommand`, sent as the real client sends it ----

    /** `sendChatMessage`: a message in the lobby chat (`SetUp`). */
    public async sendChatMessageAsync(message: string): Promise<void> {
        await this.sendLobbyMessageAsync(LobbyCommand.SendChatMessage, message);
    }

    /** `typingState`: whether this player is typing in the chat (`useChatTypingState`). */
    public async typingStateAsync(isTyping: boolean): Promise<void> {
        await this.sendLobbyMessageAsync(LobbyCommand.TypingState, isTyping);
    }

    /** `muteChat`: hides the chat in both directions for this lobby (`ChatDrawer`, `PlayerReportDialog`). */
    public async muteChatAsync(): Promise<void> {
        await this.sendLobbyMessageAsync(LobbyCommand.MuteChat);
    }

    /** `setReadyStatus`: this player's ready toggle (`LobbyReadyButtons`). */
    public async setReadyStatusAsync(ready: boolean): Promise<void> {
        await this.sendLobbyMessageAsync(LobbyCommand.SetReadyStatus, ready);
    }

    /** `startGameAsync`: the owner's start button (`LobbyReadyButtons`), and a quick rematch (`EndGameOptions`). */
    public async startGameAsync(): Promise<void> {
        await this.sendLobbyMessageAsync(LobbyCommand.StartGameAsync);
    }

    /** `updateDeck`: moves a copy of a card out of `list` into the other one, from game 2 of a set (`Deck`). */
    public async updateDeckAsync(list: DecklistSection, cardId: string): Promise<void> {
        await this.sendLobbyMessageAsync(LobbyCommand.UpdateDeck, list, cardId);
    }

    /** `updateSetting`: one of the owner's lobby settings, `requestUndo` or `allowSpectators` (`DeckSelectionCard`). */
    public async updateSettingAsync(settingName: LobbySettingKeys, value: boolean): Promise<void> {
        await this.sendLobbyMessageAsync(LobbyCommand.UpdateSetting, settingName, value);
    }

    /** `requestRematch`: asks the opponent for a rematch of this kind (`EndGameOptions`, `LobbyConcededPopup`). */
    public async requestRematchAsync(mode: RematchMode): Promise<void> {
        await this.sendLobbyMessageAsync(LobbyCommand.RequestRematch, mode);
    }

    /** `rematch`: accepts the requested rematch (`EndGameOptions`, `LobbyConcededPopup`). */
    public async rematchAsync(): Promise<void> {
        await this.sendLobbyMessageAsync(LobbyCommand.Rematch);
    }

    /** `concedeBo3`: concedes the whole best-of-three set (`LobbyReadyButtons`, `EndGameOptions`). */
    public async concedeBo3Async(): Promise<void> {
        await this.sendLobbyMessageAsync(LobbyCommand.ConcedeBo3);
    }

    /** `proceedToNextBo3Game`: confirms moving on to the next game of the set (`EndGameOptions`). */
    public async proceedToNextBo3GameAsync(): Promise<void> {
        await this.sendLobbyMessageAsync(LobbyCommand.ProceedToNextBo3Game);
    }

    /** `submitReport` for a bug report (`BugReportDialog`). */
    public async submitBugReportAsync(description: string): Promise<void> {
        await this.sendLobbyMessageAsync(LobbyCommand.SubmitReport, 'bugReport', description);
    }

    /** `submitReport` for a report against the opponent (`PlayerReportDialog`). */
    public async submitPlayerReportAsync(description: string, reportType: PlayerReportType): Promise<void> {
        await this.sendLobbyMessageAsync(LobbyCommand.SubmitReport, 'playerReport', description, reportType);
    }

    /** `reportScreenResolution`: the reply to the server's `requestScreenResolution` at game start (`Game.context`). */
    public async reportScreenResolutionAsync(width: number, height: number): Promise<void> {
        await this.sendLobbyMessageAsync(LobbyCommand.ReportScreenResolution, { width, height });
    }

    /**
     * `retransmitGameMessages`: asks again for game messages this client missed (`Game.context`). Also the
     * one command a spectator may send.
     */
    public async retransmitGameMessagesAsync(startIndex: number, endIndex: number): Promise<void> {
        await this.sendLobbyMessageAsync(LobbyCommand.RetransmitGameMessages, startIndex, endIndex);
    }

    // ---- Game commands: one per `GameCommand` ----

    /** `chat`: a message in the game chat (`ChatDrawer`). */
    public async sendGameChatAsync(message: string): Promise<void> {
        await this.sendGameMessageAsync(GameCommand.Chat, message);
    }

    /**
     * `concede`: concedes the game (`ChatDrawer`, `CurrentGameTab`). The real client sends the player's name
     * as well, which the server ignores. Also the quickest way for a spec to end a game.
     */
    public async concedeAsync(): Promise<void> {
        await this.sendGameMessageAsync(GameCommand.Concede, this.username);
    }

    /** `cardClicked`: a click on a card, by its uuid in the game state (`GameCard`, `LeaderBaseCard`). */
    public async clickCardAsync(cardUuid: string): Promise<void> {
        await this.sendGameMessageAsync(GameCommand.CardClicked, cardUuid);
    }

    /** Clicks the first card named `name` in this player's hand, as a player does to play it. Throws if there is none. */
    public async playFromHandAsync(name: string): Promise<void> {
        const card = this.hand.find((candidate) => candidate.name === name);
        if (!card) {
            throw new Error(`TestClient: user ${this.id} has no '${name}' in hand; they have ${JSON.stringify(this.hand.map((inHand) => inHand.name))}`);
        }
        await this.clickCardAsync(card.uuid);
    }

    /**
     * A prompt button from the game state, sent the way the real client's popups send one:
     * `[button.command, button.arg, button.uuid]` (`DefaultPopup`, `CardActionTray` and others).
     */
    public async clickPromptButtonAsync(button: { command: string; arg: unknown; uuid: string }): Promise<void> {
        await this.sendGameMessageAsync(button.command, button.arg, button.uuid);
    }

    /**
     * Clicks the button showing `text` on this player's current {@link prompt}, as a player would. Throws, naming the
     * buttons the prompt does have, if there is no such button or it is disabled.
     */
    public async clickButtonAsync(text: string): Promise<void> {
        const buttons = this.prompt.buttons;
        const button = buttons.find((candidate) => candidate.text === text);
        if (!button || button.disabled) {
            throw new Error(
                `TestClient: user ${this.id} has no enabled '${text}' button; their prompt ('${this.prompt.menuTitle}') has ` +
                JSON.stringify(buttons.map((candidate) => (candidate.disabled ? `${candidate.text} (disabled)` : candidate.text)))
            );
        }

        await this.clickPromptButtonAsync(button);
    }

    /** `menuButton` with an argument the real client builds itself (`DropdownPopup`, `NumberPopup`, `SelectCardsPopup`). */
    public async menuButtonAsync(arg: string | number, promptUuid: string): Promise<void> {
        await this.sendGameMessageAsync(GameCommand.MenuButton, arg, promptUuid);
    }

    /** Picks a name from the list this player is prompted with and confirms it (`DropdownPopup`). Throws if it is not in the list. */
    public async chooseListOptionAsync(option: string): Promise<void> {
        if (!this.prompt.dropdownListOptions?.includes(option)) {
            throw new Error(`TestClient: user ${this.id} has no '${option}' in their list; their prompt is '${this.prompt.menuTitle}'`);
        }
        await this.menuButtonAsync(option, this.prompt.promptUuid);
    }

    /** `perCardMenuButton`: a button shown against one card of a card-selection prompt (`SelectCardsPopup`). */
    public async perCardMenuButtonAsync(arg: string, cardUuid: string, promptUuid: string): Promise<void> {
        await this.sendGameMessageAsync(GameCommand.PerCardMenuButton, arg, cardUuid, promptUuid);
    }

    /** `statefulPromptResults`: the result of a distribution prompt (`Game.context`'s `sendGameMessage`). */
    public async statefulPromptResultsAsync(results: IStatefulPromptResults, promptUuid: string): Promise<void> {
        await this.sendGameMessageAsync(GameCommand.StatefulPromptResults, results, promptUuid);
    }

    /** `rollbackToSnapshot`: an undo (`ChatDrawer`, `CurrentGameTab`). */
    public async rollbackToSnapshotAsync(settings: IGetSnapshotSettings): Promise<void> {
        await this.sendGameMessageAsync(GameCommand.RollbackToSnapshot, settings);
    }

    /**
     * `rollbackToSnapshot` as the undo button sends it (`ChatDrawer`): a quick undo of this player's current or previous
     * action. In a public or quick lobby it asks the opponent, except for the player's one free undo of the game; even
     * that one asks when it would undo something the opponent has seen, as an undo at the first action does (it reaches
     * back into the setup) and as any undo after the end of the game does.
     */
    public async quickUndoAsync(): Promise<void> {
        const settings: IQuickSnapshotSettings & { actionOffset: number } = { type: SnapshotType.Quick, playerId: this.id, actionOffset: 0 };
        await this.rollbackToSnapshotAsync(settings);
    }

    /**
     * `rollbackToSnapshot` as "Advanced Undo" sends it (`CurrentGameTab`, offered in private lobbies): back to the start of
     * the most recent action or regroup phase.
     */
    public async phaseUndoAsync(phaseName: PhaseName.Action | PhaseName.Regroup): Promise<void> {
        const settings: IPhaseSnapshotSettings = { type: SnapshotType.Phase, phaseName };
        await this.rollbackToSnapshotAsync(settings);
    }

    /** Answers the opponent's undo request with one of the prompt's buttons (`menuButton`, through {@link clickButtonAsync}). */
    public async answerUndoRequestAsync(answer: UndoRequestAnswer): Promise<void> {
        await this.clickButtonAsync(answer);
    }

    /** `toggleOptionSetting`: an in-game option, such as `autoSingleTarget` (`GameOptionsTab`). */
    public async toggleOptionSettingAsync(settingName: PlayerOptionSetting, enabled: boolean): Promise<void> {
        await this.sendGameMessageAsync(GameCommand.ToggleOptionSetting, settingName, enabled);
    }

    /** `requeue`: puts this player back in the queue after a quick match ends (`EndGameOptions`, `LobbyConcededPopup`). */
    public async requeueAsync(): Promise<void> {
        await this.socket.simulateClientEmit('requeue');
    }

    /**
     * The graceful app-level disconnect (`sendMessage('manualDisconnect')` in the real client).
     *
     * Production's `manualDisconnect` handler (`GameServer.handleSocketConnectionAsync`) calls the
     * socket's `.disconnect()` synchronously rather than awaiting its effects, so the dispatch that
     * triggers (`GameServer.onSocketDisconnected` and everything downstream, e.g. `Lobby.removeUser`)
     * is still settling when `simulateClientEmit('manualDisconnect')` alone would resolve. Waiting
     * for it here as well is what makes this method's effects visible to the caller deterministically
     * - without it, a test reading `lobbyState` immediately afterward could race the update.
     */
    public async manualDisconnectAsync(): Promise<void> {
        await this.socket.simulateClientEmit('manualDisconnect');
        await this.socket.waitForDisconnectHandlingAsync();
    }

    /** An abrupt transport-level drop (e.g. losing network), as opposed to {@link manualDisconnectAsync}. */
    public async disconnectTransportAsync(): Promise<void> {
        this.socket.disconnect();
        await this.socket.waitForDisconnectHandlingAsync();
    }

    // ---- Inbox ----

    /** Every event received so far, optionally filtered to one event name. */
    public receivedEvents(event?: string): readonly { event: string; args: any[] }[] {
        const all = this.socket.emittedEvents;
        return event ? all.filter((e) => e.event === event) : all;
    }

    /** The most recent `lobbystate` payload received, or `undefined` if none yet. */
    public get lobbyState(): any | undefined {
        return this.lastPayload('lobbystate');
    }

    /** This player's own entry in their latest lobby state: the one that carries their full deck and its errors. */
    public get ownLobbyEntry(): any | undefined {
        return this.lobbyState?.users?.find((user: { id: string }) => user.id === this.id);
    }

    /** Each player's ready status in the latest lobby state, in the lobby's order. */
    public get readyStatuses(): boolean[] {
        return this.lobbyState.users.map((user: { ready: boolean }) => user.ready);
    }

    /** How many copies of the card with `cardId` are in one section of this player's deck, as their lobby state shows it. */
    public copiesInDeck(section: DecklistSection, cardId: string): number {
        const { deck, sideboard } = this.ownLobbyEntry.deck;
        const cards: { id: string; count: number }[] | undefined = section === DecklistSection.Deck ? deck : sideboard;
        return cards?.find((entry) => entry.id === cardId)?.count ?? 0;
    }

    /**
     * The best-of-three set this client's latest lobby state reports: the game number, each player's wins and name, and
     * how the set ended. Throws if the client has no lobby state, or the lobby is not playing a set.
     */
    public get setHistory(): IBestOfThreeClientWinHistory {
        const winHistory: IClientWinHistory | undefined = this.lobbyState?.winHistory;
        if (winHistory?.gamesToWinMode !== GamesToWinMode.BestOfThree) {
            throw new Error(`user ${this.id} has not been sent a best-of-three set's lobby state (win history: ${JSON.stringify(winHistory)})`);
        }

        return winHistory;
    }

    /** The most recent `gamestate` payload received, or `undefined` if none yet. */
    public get gameState(): any | undefined {
        return this.lastPayload('gamestate');
    }

    /** This player's own prompt, from their latest `gamestate`. Throws if they have not been sent one. */
    public get prompt(): IPromptState {
        const prompt = this.gameState?.players?.[this.id]?.promptState;
        if (!prompt) {
            throw new Error(`TestClient: user ${this.id} has not been sent a game state with their prompt in it`);
        }

        return prompt;
    }

    /** The cards in this player's hand, from their latest `gamestate`. */
    public get hand(): IHandCard[] {
        return this.gameState?.players?.[this.id]?.cardPiles?.hand ?? [];
    }

    /**
     * What this player is shown of the undo they can make, from their latest `gamestate` (`availableSnapshots`): `null` when
     * undo is off. Throws if they have not been sent a game state.
     */
    public get availableUndo(): IAvailableSnapshotsState | null {
        const self = this.gameState?.players?.[this.id];
        if (!self) {
            throw new Error(`TestClient: user ${this.id} has not been sent a game state with themselves in it`);
        }
        return self.availableSnapshots ?? null;
    }

    /**
     * A card of `owner`'s by name, as this client was last sent it: in their hand, in an arena, or their base or leader. For
     * clicking a card on a board a spec wrote (`ServerTestHarness.startScriptedGameAsync`). Throws if there is none, naming
     * the cards there are.
     */
    public cardNamed(name: string, owner: TestClient = this): IHandCard {
        const state = this.playerStateOf(owner);
        const cards: IHandCard[] = [...(state.cardPiles?.hand ?? []), ...this.unitCardsOf(owner), state.base, state.leader]
            .filter((card) => card != null);
        const card = cards.find((candidate) => candidate.name === name);
        if (!card) {
            throw new Error(`TestClient: user ${owner.id} has no '${name}' in hand, in play, or as their base or leader; they have ${JSON.stringify(cards.map((candidate) => candidate.name))}`);
        }
        return card;
    }

    /** The names of `owner`'s units in the ground and space arenas, as this client was last sent them. */
    public unitsInPlayOf(owner: TestClient = this): string[] {
        return this.unitCardsOf(owner).map((card) => card.name);
    }

    private unitCardsOf(owner: TestClient): IHandCard[] {
        const piles = this.playerStateOf(owner).cardPiles ?? {};
        return [...(piles.groundArena ?? []), ...(piles.spaceArena ?? [])];
    }

    /**
     * How a spectator is sent this player (`SpectatorView`): by the seat they sit in, numbered in the order the game
     * lists its players, which is the order of this player's own latest game state. Throws if they have not been sent one.
     */
    public get spectatorSeat(): ISpectatorSeat {
        const index = Object.keys(this.gameState?.players ?? {}).indexOf(this.id);
        if (index === -1) {
            throw new Error(`TestClient: user ${this.id} has not been sent a game state with themselves in it`);
        }

        return SpectatorView.seatAt(index);
    }

    /**
     * `player`'s action timer as this client was last sent it. `player` is this client, its opponent, or a player it
     * is watching (whom a spectator is sent by {@link spectatorSeat}). The client counts down between game states, so
     * this is the time left as of the latest one.
     */
    public timerOf(player: TestClient): IActionTimerView {
        const playerState = this.playerStateOf(player);
        return {
            turnTimeRemainingSeconds: playerState.turnTimeRemainingSeconds ?? null,
            mainTimeRemainingSeconds: playerState.mainTimeRemainingSeconds,
            timeRemainingStatus: playerState.timeRemainingStatus,
            isRunning: playerState.timerIsRunning,
        };
    }

    /**
     * The main time `player` was last given back at the end of a round, as this client was last sent it (`mainTimeGrant`,
     * which forceteki-client animates), or null before any round has ended or in a game without timers (the game state
     * leaves the field out then, as it does every null). Kept apart from {@link timerOf} because it is a record of a past
     * event, not the timer's current state.
     */
    public mainTimeGrantOf(player: TestClient): IMainTimeGrant | null {
        return this.playerStateOf(player).mainTimeGrant ?? null;
    }

    /**
     * `player`'s part of the latest game state this client was sent (keyed by {@link spectatorSeat} when this client is
     * a spectator); throws if it has not been sent one with them in it.
     */
    private playerStateOf(player: TestClient): any {
        const playerKey = this.connectedAsSpectator ? player.spectatorSeat.id : player.id;
        const playerState = this.gameState?.players?.[playerKey];
        if (!playerState) {
            throw new Error(`TestClient: user ${this.id} has not been sent a game state with player ${playerKey} in it`);
        }

        return playerState;
    }

    /**
     * The id of the lobby this client is in, from its latest `lobbystate`: the `lobbyId` in the connection link a real
     * client hands to someone joining by link, or, for a quick lobby (which has no link), the lobby state's own id.
     */
    public get lobbyId(): string {
        const lobbyState = this.lobbyState;
        if (!lobbyState) {
            throw new Error(`TestClient: user ${this.id} has not received a lobby state yet - connect to a lobby first`);
        }

        return lobbyState.connectionLink ? new URL(lobbyState.connectionLink).searchParams.get('lobbyId') : lobbyState.id;
    }

    /** The most recent matching status supplied as the second queueHeartbeat argument. */
    public get queueMatchmakingStatus(): IQueueMatchmakingStatus | undefined {
        const heartbeats = this.receivedEvents('queueHeartbeat');
        return heartbeats.length > 0 ? heartbeats[heartbeats.length - 1].args[1] : undefined;
    }

    /** Every `connection_error` message received so far. */
    public get connectionErrors(): string[] {
        return this.receivedEvents('connection_error').map((e) => e.args[0]);
    }

    /** Every command of this client's the server has refused so far, oldest first (the `commandRejected` event). */
    public get rejections(): ICommandRejection[] {
        return this.receivedEvents(commandRejectedEvent).map((e) => e.args[0]);
    }

    /** The lobby chat as of this client's latest `lobbystate`, oldest line first: chat messages, alerts and log lines. */
    public get lobbyChat(): IChatEntry[] {
        return toChatEntries(this.lobbyState?.gameChat?.messages);
    }

    /** The text of each line of {@link lobbyChat}, in order. */
    public get lobbyChatLines(): string[] {
        return this.lobbyChat.map((entry) => entry.text);
    }

    /**
     * The game chat this client has been sent on its current socket, oldest line first. Each `gamestate`
     * carries only the lines that are new since the last one, so these are all of them in the order they
     * arrived; a line the server sends again (after a reconnect, or on request) appears again.
     */
    public get gameChat(): IChatEntry[] {
        return this.receivedEvents('gamestate').flatMap((e) => toChatEntries(e.args[0]?.newMessages));
    }

    /** The text of each line of {@link gameChat}, in order. */
    public get gameChatLines(): string[] {
        return this.gameChat.map((entry) => entry.text);
    }

    /** The game chat lines this client has been sent again on request ({@link retransmitGameMessagesAsync}), in order. */
    public get resentGameChat(): IChatEntry[] {
        return this.receivedEvents('retransmitResponse').flatMap((e) => toChatEntries(e.args[0]?.messages));
    }

    /** What `sender` has said in the lobby chat, as this client sees it. */
    public lobbyChatFrom(sender: TestClient): string[] {
        return TestClient.messagesFrom(this.lobbyChat, sender);
    }

    /** What `sender` has said in the game chat, as this client has been sent it. */
    public gameChatFrom(sender: TestClient): string[] {
        return TestClient.messagesFrom(this.gameChat, sender);
    }

    private static messagesFrom(chat: IChatEntry[], sender: TestClient): string[] {
        return chat.filter((entry) => entry.senderId === sender.id).map((entry) => entry.text);
    }

    private lastPayload(event: string): any | undefined {
        const matches = this.receivedEvents(event);
        return matches.length > 0 ? matches[matches.length - 1].args[0] : undefined;
    }
}

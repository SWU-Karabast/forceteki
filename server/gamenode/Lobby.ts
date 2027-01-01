import { Game } from '../game/core/Game';
import { v4 as uuid, v4 as uuidv4 } from 'uuid';
import type Socket from '../socket';
import { Contract } from '../game/core/utils/Contract';
import { EnumHelpers } from '../game/core/utils/EnumHelpers';
import type { ICommandRejection } from './SocketCommands';
import {
    CommandRejectedError,
    CommandRejectionReason,
    commandRejectedEvent,
    GameCommand,
    isChatMessage,
    LobbyCommand,
    LobbySettingKeys,
    maxChatMessageLength,
    rejectCommandUnless,
    spectatorCommands
} from './SocketCommands';
import { logger } from '../logger';
import { GameChat } from '../game/core/chat/GameChat';
import { SpectatorView } from './SpectatorView';
import type { ISpectatorGameState, ISpectatorLobbyState, ISpectatorMessage } from './SpectatorView';
import type { IChatPlayer } from '../game/core/chat/GameChat';
import type { User } from '../utils/user/User';
import type { IUser } from '../Settings';
import { getUserWithDefaultsSet } from '../Settings';
import type { CardDataGetter } from '../utils/cardData/CardDataGetter';
import { Deck } from '../utils/deck/Deck';
import { DeckValidator } from '../utils/deck/DeckValidator';
import type { IDeckValidationFailures, IDeckValidationProperties, ISwuDbFormatDecklist } from '../utils/deck/DeckInterfaces';
import { DecklistSection, DeckSource, DeckValidationFailureReason, ScoreType } from '../utils/deck/DeckInterfaces';
import type { GameConfiguration, IInitiativeChooser } from '../game/core/GameInterfaces';
import type { GameServer } from './GameServer';
import { CosmeticsService } from '../utils/cosmetics/CosmeticsService';
import type { CardPool } from '../game/core/Constants';
import {
    AlertType,
    ChatObjectType,
    GameEndReason,
    GameErrorSeverity,
    GamesToWinMode,
    InitiativeChoiceReason,
    RematchMode,
    SwuGameFormat
} from '../game/core/Constants';
import { UndoMode } from '../game/core/snapshot/SnapshotManager';
import { UndoOutcome } from '../game/core/snapshot/SnapshotInterfaces';
import { rejectUnusableGameCommandArguments } from './GameCommandArguments';
import type { DiscordDispatcher } from './DiscordDispatcher';
import type { Player } from '../game/core/Player';
import type { IQueueFormatKey } from './QueueHandler';
import { isBestOfThreeFormat } from './MatchConfigurations';
import type { IMatchmakingSearchContext } from './MatchmakingRules';
import { SimpleActionTimer } from '../game/core/actionTimer/SimpleActionTimer';
import { PlayerTimeRemainingStatus } from '../game/core/actionTimer/IActionTimer';
import { ModerationType } from '../services/DynamoDBInterfaces';
import type { ISerializedMessage } from '../game/Interfaces';
import type { IScheduledTask, IScheduler } from '../utils/IScheduler';
import type { IGameNodeConfig } from './GameNodeConfig';
import { PlayerReportType, ReportType } from '../game/Interfaces';
import type { IStatsMessageFormat } from '../utils/stats/statsMessages';
import { ReportDimensionsSchema } from '../services/DynamoDBInterfaceSchemas';
import { SlidingWindowRateLimiter } from '../utils/SlidingWindowRateLimiter';
import {
    createStatsMessage,
    StatsMessageKey,
    StatsSaveStatus,
    StatsSource,
    updateStatsMessage
} from '../utils/stats/statsMessages';

interface LobbySpectatorWrapper {
    id: string;
    username: string;
    state: 'connected' | 'disconnected';
    socket?: Socket;
    user?: User;
}

/** How a scripted game (`GameServer.startScriptedGameAsync`, a test game) is played. */
export interface IScriptedGameOptions {

    /** The game's undo policy. Default `UndoMode.Free`. */
    undoMode?: UndoMode;

    /**
     * Whether the players have action timers, running on the lobby's scheduler, with the game pushing each change to the
     * players as a live game does. Default false: a test game is never timed and pushes nothing on its own.
     */
    actionTimers?: boolean;

    /**
     * The lobby's best-of mode. Best of three makes the game a set's, its first unless {@link earlierSetGames} says
     * otherwise, kept as a live set's game is: its players are recorded as the set's, its result counts towards the set's
     * score, and, with action timers, a player who runs out of time forfeits the set. The set's later games start from the
     * players' decks, as in a live set, so they are refused when the board's decks are too small to start a game. Default
     * best of one.
     */
    gamesToWinMode?: GamesToWinMode;

    /**
     * In best of three, how the set's games before this one ended, in order, which makes the game the set's next: its game
     * number follows theirs, and they count towards the set's score. They must leave the set undecided, with no player on
     * two wins. Default none: the game is the set's first.
     */
    earlierSetGames?: ScriptedSetGameResult[];
}

/** How one of a scripted set game's earlier games ended ({@link IScriptedGameOptions.earlierSetGames}). */
export enum ScriptedSetGameResult {
    Player1Won = 'player1Won',
    Player2Won = 'player2Won',
    Draw = 'draw',
}

/**
 * Who is watching a lobby's game, as sent to its players and spectators. It counts spectators rather than naming
 * them, so that nobody learns who is watching.
 */
export interface ISpectatorSummary {

    /** Spectators connected now. One inside the reconnect grace window is not counted. */
    count: number;
}

/** How a best-of-three set ended, as its `setEndResult` says. */
export enum Bo3SetEndedReason {
    Concede = 'concede',
    OnePlayerLobbyTimeout = 'onePlayerLobbyTimeout',
    WonTwoGames = 'wonTwoGames',
}

interface IBo3ConcedeResult {
    endedReason: Bo3SetEndedReason.Concede;
    concedingPlayerId: string;
}

interface IBo3OnePlayerTimeoutResult {
    endedReason: Bo3SetEndedReason.OnePlayerLobbyTimeout;
    timeoutPlayerId: string;
}

interface IBo3WonGamesResult {
    endedReason: Bo3SetEndedReason.WonTwoGames;
}

type IBo3SetEndResult = IBo3ConcedeResult | IBo3OnePlayerTimeoutResult | IBo3WonGamesResult;

interface IBestOfOneHistory {
    gamesToWinMode: GamesToWinMode.BestOfOne;
    lastWinnerId?: string;

    /** Tracks if either player changed their deck since the last game (for first player selection) */
    deckChangedSinceLastGame?: boolean;
}

interface IBestOfThreeHistory {
    gamesToWinMode: GamesToWinMode.BestOfThree;

    /** The current game number (1, 2, or 3) */
    currentGameNumber: number;

    /** Array of player IDs who won each game, or 'draw' for drawn games */
    winnerIdsInOrder: (string | 'draw')[];

    /** How the set ended (concede, timeout, or won games). Undefined if set is ongoing. */
    setEndResult?: IBo3SetEndResult;

    /** Map of player IDs to usernames, initialized when game 1 starts */
    playerNames?: Record<string, string>;
}

type IGameWinHistory = IBestOfOneHistory | IBestOfThreeHistory;

/** A best-of-one's win history, as the client is sent it in the lobby state. */
export interface IBestOfOneClientWinHistory {
    gamesToWinMode: GamesToWinMode.BestOfOne;
    lastWinnerId?: string;
}

/** A best-of-three's win history, as the client is sent it in the lobby state. */
export interface IBestOfThreeClientWinHistory {
    gamesToWinMode: GamesToWinMode.BestOfThree;

    /** The current game number (1, 2, or 3) */
    currentGameNumber: number;

    /** Games won so far by each player id, including players who have won none */
    winsPerPlayer: Record<string, number>;

    /** How the set ended. Undefined if the set is ongoing. */
    setEndResult?: IBo3SetEndResult;

    /** Map of player IDs to usernames, initialized when game 1 starts */
    playerNames?: Record<string, string>;
}

/** The `winHistory` the client is sent in the lobby state. */
export type IClientWinHistory = IBestOfOneClientWinHistory | IBestOfThreeClientWinHistory;

export interface LobbyUserWrapper extends LobbySpectatorWrapper {
    ready: boolean;
    deck?: Deck;
    deckValidationErrors?: IDeckValidationFailures;
    importDeckValidationErrors?: IDeckValidationFailures;
    reportedBugs: number;
    matchmakingSearchContext?: IMatchmakingSearchContext;
}

export enum MatchmakingType {
    PublicLobby = 'publicLobby',
    PrivateLobby = 'privateLobby',
    Quick = 'quick',
}

export interface RematchRequest {
    initiator?: string;
    mode: RematchMode;
}

export class Lobby {
    private static readonly MaxGameMessageErrors = 100;

    /** Seconds a quick lobby's countdown counts down from. */
    private static readonly QuickLobbyCountdownStartSeconds = 5;

    private static readonly QuickLobbyCountdownTickMs = 1000;

    /**
     * How long after a quick lobby is set up its game can first start: the countdown ticks down from
     * {@link QuickLobbyCountdownStartSeconds} to 0, and the game starts on the tick after that once both
     * players are connected.
     */
    public static readonly QuickLobbyCountdownMs = (Lobby.QuickLobbyCountdownStartSeconds + 1) * Lobby.QuickLobbyCountdownTickMs;

    /**
     * The shortest time between two pushes of a change in who is watching. The first change is pushed at once, and
     * any more within this time are combined into one push when it ends.
     */
    public static readonly SpectatorSummaryPushIntervalMs = 2000;

    /**
     * How often each player or spectator may ask for game log entries again (`retransmitGameMessages`): at most
     * `perWindow` times within any `windowMs`. The client asks once whenever it finds entries missing from its copy of
     * the log, as it does after a reload, so this leaves room for many reloads a minute.
     */
    public static readonly GameMessageResendLimit = { perWindow: 10, windowMs: 60 * 1000 };

    /**
     * How many commands each player or spectator may send the lobby, on the `lobby` and `game` events together: at most
     * `perWindow` within any `windowMs`. Someone playing sends a command per click and a few more besides, far fewer than
     * this. Past it, the sender's commands are refused until enough of theirs leave the window.
     */
    public static readonly CommandLimit = { perWindow: 100, windowMs: 10 * 1000 };

    /**
     * How long the user who creates a lobby has to connect to it. The lobby is made over HTTP and its owner's client then
     * opens a socket to it, which takes moments.
     */
    public static readonly OwnerConnectWindowMs = 60 * 1000;

    private readonly _id: string;
    private readonly _lobbyName: string;
    public readonly isPrivate: boolean;
    private readonly connectionLink?: string;
    private readonly gameChat: GameChat;
    private readonly cardDataGetter: CardDataGetter;
    private readonly deckValidator: DeckValidator;
    private readonly testGameBuilder?: any;
    private readonly server: GameServer;
    private readonly lobbyCreateTime: Date;
    private readonly swuStatsEnabled: boolean = true;
    private readonly swuBaseEnabled: boolean = true;
    private readonly discordDispatcher: DiscordDispatcher;
    private readonly scheduler: IScheduler;
    private readonly config: IGameNodeConfig;
    private readonly previousAuthenticatedStatusByUser = new Map<string, boolean>();
    public readonly cardPool: CardPool;

    // configurable lobby properties
    private undoMode: UndoMode = UndoMode.Disabled;
    private allowSpectators = false;

    private game?: Game;

    /** Whether a game has started in the lobby ({@link hasStartedGame}); set as the first starts, and never cleared. */
    private gameStarted = false;

    /**
     * Who chose who started the lobby's latest game with the initiative, recorded as it ends, which a set gives the next
     * game's choice to after a draw; undefined for a game that began past its setup, as a scripted one may.
     */
    private latestGameInitiativeChooserId?: string;
    public users: LobbyUserWrapper[] = [];
    public spectators: LobbySpectatorWrapper[] = [];
    private lobbyOwnerId: string;
    public userWhoMutedChat: string;
    public matchmakingType: MatchmakingType;
    public gameFormat: SwuGameFormat;
    private rematchRequest?: RematchRequest = null;
    private userLastActivity = new Map<string, Date>();
    private matchingCountdownText?: string;
    private matchingCountdownTask?: IScheduledTask;
    private usersLeftCount = 0;
    private gameMessageErrorCount = 0;
    private statsUpdateStatus = new Map<string, Map<StatsSource, IStatsMessageFormat>>();

    private winHistory: IGameWinHistory;
    private bo3NextGameConfirmedBy?: Set<string>;
    private bo3TransitionTask?: IScheduledTask;
    private bo3LobbyReadyTimer?: SimpleActionTimer;
    private bo3LobbyLoadedAt?: Date;
    private spectatorSummaryCooldownTask?: IScheduledTask;
    private spectatorSummaryPushPending = false;

    /** The owner the lobby is waiting on to connect, and when it stops waiting ({@link startOwnerConnectWindow}). */
    private ownerConnectWindow?: { userId: string; task: IScheduledTask };

    /** Each participant's requests for game log entries again, by user id ({@link GameMessageResendLimit}). */
    private readonly gameMessageResends: SlidingWindowRateLimiter;

    /** Each participant's commands, by user id ({@link CommandLimit}). */
    private readonly commandsSent: SlidingWindowRateLimiter;

    /** The participants whose commands are being refused under {@link CommandLimit}, until one of theirs is accepted again. */
    private readonly usersOverCommandLimit = new Set<string>();

    /**
     * How spectators see the players of the lobby's latest game, by seat. Kept after the game is gone, so a spectator
     * sent the lobby state between games is told the score by the same seats it watched.
     */
    private spectatorView: SpectatorView | null = null;

    public constructor(
        lobbyName: string,
        matchmakingType: MatchmakingType,
        gameFormat: SwuGameFormat,
        gamesToWinMode: GamesToWinMode,
        cardPool: CardPool,
        cardDataGetter: CardDataGetter,
        deckValidator: DeckValidator,
        gameServer: GameServer,
        discordDispatcher: DiscordDispatcher,
        scheduler: IScheduler,
        config: IGameNodeConfig,
        testGameBuilder?: any
    ) {
        Contract.assertTrue(
            [MatchmakingType.PublicLobby, MatchmakingType.PrivateLobby, MatchmakingType.Quick].includes(matchmakingType),
            `Lobby game type ${matchmakingType} doesn't match any MatchmakingType values`
        );
        this.scheduler = scheduler;
        this.config = config;
        this.gameMessageResends = new SlidingWindowRateLimiter(Lobby.GameMessageResendLimit.windowMs, scheduler);
        this.commandsSent = new SlidingWindowRateLimiter(Lobby.CommandLimit.windowMs, scheduler);
        this.lobbyCreateTime = scheduler.currentDate();
        this._id = uuid();
        this._lobbyName = lobbyName || `Game #${this._id.substring(0, 6)}`;
        this.gameChat = new GameChat(() => this.sendLobbyState());
        this.connectionLink = matchmakingType !== MatchmakingType.Quick ? this.createLobbyLink() : null;
        this.isPrivate = matchmakingType === MatchmakingType.PrivateLobby;
        this.allowSpectators = matchmakingType !== MatchmakingType.PrivateLobby;
        this.matchmakingType = matchmakingType;
        this.cardDataGetter = cardDataGetter;
        this.testGameBuilder = testGameBuilder;
        this.deckValidator = deckValidator;
        this.gameFormat = gameFormat;
        this.server = gameServer;
        this.discordDispatcher = discordDispatcher;
        this.undoMode = matchmakingType === MatchmakingType.PrivateLobby ? UndoMode.Free : UndoMode.Request;
        this.cardPool = cardPool;

        switch (gamesToWinMode) {
            case GamesToWinMode.BestOfOne:
                this.setBo1History();
                break;
            case GamesToWinMode.BestOfThree:
                this.initializeBo3History();
                break;
            default:
                Contract.fail(`Invalid games to win mode: ${gamesToWinMode}`);
        }
    }

    public get id(): string {
        return this._id;
    }

    public get name(): string {
        return this._lobbyName;
    }

    public get format(): SwuGameFormat {
        return this.gameFormat;
    }

    public get spectationAllowed(): boolean {
        return this.allowSpectators;
    }

    /**
     * Whether someone not already watching may start to: the lobby allows spectators and its game is being played. A game
     * that has ended takes no new spectators, nor does a lobby between games; those already watching stay. An undo that
     * takes the game back into play opens it again, since whether it has ended follows the game's state.
     */
    public get isOpenToNewSpectators(): boolean {
        return this.allowSpectators && this.hasGameInProgress;
    }

    /** Whether the lobby has a game that has not ended. An undo past a game's end puts it back in progress. */
    private get hasGameInProgress(): boolean {
        return this.game != null && !this.game.isEnded;
    }

    /**
     * Whether the lobby takes a new player through `join-lobby`, the way the lobby browser offers it: a public lobby that
     * has not had a game. A private lobby is joined by its link, and a matched lobby only by the players matched into it.
     */
    public get isOpenToJoinRequests(): boolean {
        return !this.isPrivate && this.matchmakingType !== MatchmakingType.Quick && !this.hasStartedGame();
    }

    /** Whether `userId` is one of the lobby's spectators, including one inside the reconnect grace window. */
    public hasSpectator(userId: string): boolean {
        return this.spectators.some((spectator) => spectator.id === userId);
    }

    public get gamesToWinMode(): GamesToWinMode {
        return this.winHistory.gamesToWinMode;
    }

    /**
     * Whether the lobby's best-of-three set has started: its first game has begun. Before that, a player may leave it
     * freely, and nobody may concede it. False in best of one.
     */
    private get hasBo3SetStarted(): boolean {
        return this.winHistory.gamesToWinMode === GamesToWinMode.BestOfThree && (this.winHistory.currentGameNumber > 1 || this.game != null);
    }

    /**
     * Whether the lobby's best-of-three set has ended: its result is recorded, which the game that gives a player a
     * second win does as it ends. False in best of one.
     */
    private get isBo3SetDecided(): boolean {
        return this.winHistory.gamesToWinMode === GamesToWinMode.BestOfThree && this.winHistory.setEndResult != null;
    }

    /**
     * Whether the lobby's best-of-one may become a best-of-three set (`bo1ConvertToBo3`). A private lobby's may, as may any
     * while the server allows anonymous players a set. Otherwise a public lobby's, or a matched one's, needs a signed-in
     * player, and one is enough: a signed-in player may play a set against an anonymous one.
     */
    private get mayBecomeBestOfThree(): boolean {
        if (this.isPrivate || this.config.allowAnonymousBestOfThree) {
            return true;
        }
        return this.users.some((user) => this.getLobbyUserAccount(user)?.isAuthenticatedUser() === true);
    }

    /** Whether a player of the lobby's best-of-three set has won two of its games. */
    private hasBo3PlayerWithTwoWins(): boolean {
        Contract.assertTrue(this.winHistory.gamesToWinMode === GamesToWinMode.BestOfThree);
        return Object.values(this.countWinsPerPlayer(this.winHistory.winnerIdsInOrder)).some((wins) => wins >= 2);
    }

    /** A finished game releases a Bo1 player; a Bo3 player must finish the whole set. */
    public get isMatchComplete(): boolean {
        if (this.winHistory.gamesToWinMode === GamesToWinMode.BestOfThree) {
            return this.isBo3SetDecided;
        }

        // Use the current game state so undoing a win makes the match active again.
        return this.game?.isEnded ?? false;
    }

    public get queueFormatKey(): IQueueFormatKey {
        return { format: this.format, cardPool: this.cardPool, gamesToWinMode: this.gamesToWinMode };
    }

    private get useActionTimers(): boolean {
        return (
            (this.matchmakingType === MatchmakingType.Quick || this.matchmakingType === MatchmakingType.PublicLobby) &&
            this.config.actionTimersEnabled
        );
    }

    private setBo1History(winnerId?: string): void {
        this.winHistory = {
            gamesToWinMode: GamesToWinMode.BestOfOne,
            lastWinnerId: winnerId
        };
    }

    private initializeBo3History(bo1WinnerId?: string): void {
        this.winHistory = {
            gamesToWinMode: GamesToWinMode.BestOfThree,
            currentGameNumber: bo1WinnerId ? 2 : 1,
            winnerIdsInOrder: bo1WinnerId ? [bo1WinnerId] : []
        };

        this.bo3NextGameConfirmedBy = new Set<string>();
        this.initializeBo3LobbyReadyTimer();
    }

    /**
     * Counts wins per player from an array of winner IDs.
     * @param winnerIds Array of player IDs who won each game, or 'draw' for drawn games
     * @returns Record mapping player IDs to their win counts
     */
    private countWinsPerPlayer(winnerIds: (string | 'draw')[]): Record<string, number> {
        const winsPerPlayer: Record<string, number> = {};
        for (const winnerId of winnerIds) {
            if (winnerId !== 'draw') {
                winsPerPlayer[winnerId] = (winsPerPlayer[winnerId] || 0) + 1;
            }
        }
        return winsPerPlayer;
    }

    /**
     * Get win history data formatted for the frontend client
     */
    private getWinHistoryForClient(): IClientWinHistory {
        if (this.winHistory.gamesToWinMode === GamesToWinMode.BestOfOne) {
            return {
                gamesToWinMode: this.winHistory.gamesToWinMode,
                lastWinnerId: this.winHistory.lastWinnerId
            };
        }

        // Bo3 mode
        const winsPerPlayer = this.countWinsPerPlayer(this.winHistory.winnerIdsInOrder);

        // Ensure all players are included in winsPerPlayer, even if they have 0 wins
        if (this.winHistory.playerNames) {
            for (const playerId of Object.keys(this.winHistory.playerNames)) {
                if (!(playerId in winsPerPlayer)) {
                    winsPerPlayer[playerId] = 0;
                }
            }
        }

        return {
            gamesToWinMode: this.winHistory.gamesToWinMode,
            currentGameNumber: this.winHistory.currentGameNumber,
            winsPerPlayer,
            setEndResult: this.winHistory.setEndResult,
            playerNames: this.winHistory.playerNames
        };
    }

    public getLobbyState(user?: LobbyUserWrapper): any {
        return {
            id: this._id,
            lobbyName: this._lobbyName,
            users: this.users.map((u) => this.buildLobbyUserData(u, user?.id === u.id)),
            spectatorCount: this.getSpectatorSummary().count,
            gameOngoing: !!this.game,
            gameChat: this.gameChat,
            lobbyOwnerId: this.lobbyOwnerId,
            isPrivate: this.isPrivate,
            connectionLink: this.connectionLink,
            spectateLink: this.spectationAllowed ? this.createSpectateLink() : undefined,
            gameType: this.matchmakingType,
            userWhoMutedChat: this.userWhoMutedChat,
            gameFormat: this.gameFormat,
            rematchRequest: this.rematchRequest,
            matchingCountdownText: this.matchingCountdownText,
            cardPool: this.cardPool,
            winHistory: this.getWinHistoryForClient(),
            hasConfirmedNextGame: this.gamesToWinMode === GamesToWinMode.BestOfThree && user
                ? this.bo3NextGameConfirmedBy?.has(user.id) ?? false
                : undefined,
            sideboardTimeoutStatus: this.bo3LobbyReadyTimer?.timeRemainingStatus,
            settings: {
                requestUndo: this.undoMode === UndoMode.Request,
                allowSpectators: this.allowSpectators,
            },
        };
    }

    private isUserChatDisabled(user: LobbyUserWrapper): boolean {
        const lobbyChatMuted = user.id === this.userWhoMutedChat;

        return this.isUserModerationMuted(user) || lobbyChatMuted || this.hasUserDisabledChatInPreferences(user);
    }

    private isUserModerationMuted(user: LobbyUserWrapper): boolean {
        const isLegacyModerationMuted = this.getLobbyUserAccount(user)?.getModeration()?.moderationType === ModerationType.Mute;
        const isModActionMuted = this.server.modActionService?.isPlayerMuted(user.id) ?? false;

        return isLegacyModerationMuted || isModActionMuted;
    }

    private hasUserDisabledChatInPreferences(user: LobbyUserWrapper): boolean {
        return !this.isPrivate && this.getLobbyUserAccount(user)?.getPreferences()?.gameOptions?.muteChat === true;
    }

    /** The user's account, or `undefined` for a user created ahead of their first socket connection. */
    private getLobbyUserAccount(user: LobbyUserWrapper): User | undefined {
        return user.socket?.user ?? user.user;
    }

    /** Matches the `authenticated` flag the client receives. */
    private isLobbyUserAnonymous(user: LobbyUserWrapper): boolean {
        const account = this.getLobbyUserAccount(user);
        return !!account && !account.isAuthenticatedUser();
    }

    /**
     * Server-side copy of the client's chat rules (`getChatDisabledInfo` in both `Chat` and `ChatDrawer`),
     * so a modified client cannot send messages the official client would not let it send.
     */
    private getChatBlockedReason(sender: LobbyUserWrapper): string | null {
        if (this.isPrivate) {
            return null;
        }

        const opponent = this.users.find((u) => u.id !== sender.id);

        if (!this.config.allowAnonymousChat && this.isLobbyUserAnonymous(sender)) {
            return 'sender is anonymous';
        }
        if (this.isUserModerationMuted(sender)) {
            return 'sender is muted';
        }
        if (!this.config.allowAnonymousChat && opponent && this.isLobbyUserAnonymous(opponent)) {
            return 'opponent is anonymous';
        }
        if (sender.id === this.userWhoMutedChat) {
            return 'sender muted the lobby chat';
        }
        if (this.hasUserDisabledChatInPreferences(sender)) {
            return 'sender disabled chat in preferences';
        }
        if (opponent && this.isUserChatDisabled(opponent)) {
            return 'opponent has chat disabled';
        }

        return null;
    }

    /** Returns whether the user may chat, logging a warning if not. */
    private checkUserCanChat(userId: string, context: string): boolean {
        const sender = this.users.find((u) => u.id === userId);
        if (!sender) {
            return false;
        }

        const blockedReason = this.getChatBlockedReason(sender);
        if (blockedReason) {
            logger.warn(`Lobby: dropped ${context} from user ${userId}: ${blockedReason}`, { lobbyId: this.id, userId });
            return false;
        }

        return true;
    }

    private buildLobbyUserData(user: LobbyUserWrapper, fullData = false) {
        const authenticatedStatus = user.socket?.user.isAuthenticatedUser();

        const previousAuthenticatedStatus = this.previousAuthenticatedStatusByUser.get(user.id);
        if (previousAuthenticatedStatus != null && previousAuthenticatedStatus !== authenticatedStatus) {
            const prevAuthProps = { authenticated: previousAuthenticatedStatus, username: user.username };
            const newAuthProps = { authenticated: authenticatedStatus, username: user.socket.user.getUsername() };

            logger.warn(`Lobby: user ${user.id} authentication status changed. Previous value: ${JSON.stringify(prevAuthProps)}, new value: ${JSON.stringify(newAuthProps)}`, { lobbyId: this.id, userId: user.id });
        }

        this.previousAuthenticatedStatusByUser.set(user.id, authenticatedStatus);

        const basicData = {
            id: user.id,
            username: user.username,
            state: user.state,
            ready: user.ready,
            authenticated: authenticatedStatus,
            chatDisabled: this.isUserChatDisabled(user)
        };

        const extendedData = fullData ? {
            deck: user.deck?.getDecklist(),
            reportedBugs: user.reportedBugs,
            deckErrors: user.deckValidationErrors,
            importDeckErrors: user.importDeckValidationErrors,
            unimplementedCards: this.deckValidator.getUnimplementedCardsInDeck(user.deck?.getDecklist()),
            minDeckSize: user.deck?.base.id ? this.deckValidator.getMinimumSideboardedDeckSize(user.deck?.base.id, this.format) : 50,
            maxSideBoard: DeckValidator.getMaxSideboardSize(this.format, this.cardPool),
        } : {
            deck: user.deck?.getLeaderBase(),
        };

        return { ...basicData, ...extendedData };
    }


    public getLastActivityForUser(userId: string): Date | null {
        return this.userLastActivity.get(userId);
    }

    /** When anyone last did something in this lobby, or when it was created if nobody has yet */
    public getLastActivity(): Date {
        let lastActivity = this.lobbyCreateTime;
        for (const activity of this.userLastActivity.values()) {
            if (activity > lastActivity) {
                lastActivity = activity;
            }
        }
        return lastActivity;
    }

    private createLobbyLink(): string {
        return `${this.config.clientBaseUrl}/lobby?lobbyId=${this._id}`;
    }

    private createSpectateLink(): string {
        return `${this.config.clientBaseUrl}/spectate?lobbyId=${this._id}`;
    }

    private updateUserLastActivity(id: string): void {
        // if we received a message we know the user is connected
        this.getUser(id).state = 'connected';

        this.recordUserActivity(id);
    }

    /** Records that the user did something now, which says nothing about whether they are connected. */
    private recordUserActivity(id: string): void {
        this.userLastActivity.set(id, this.scheduler.currentDate());
    }

    public hasPlayer(id: string) {
        return this.users.some((u) => u.id === id);
    }

    public createLobbyUser(user: User, decklist = null, matchmakingSearchContext?: IMatchmakingSearchContext): void {
        const existingUser = this.users.find((u) => u.id === user.getId());
        const deck = decklist ? new Deck(decklist, this.cardDataGetter) : null;
        if (existingUser) {
            existingUser.deck = deck;
            if (matchmakingSearchContext) {
                existingUser.matchmakingSearchContext = matchmakingSearchContext;
            }
            return;
        }
        this.users.push(({
            id: user.getId(),
            username: user.getUsername(),
            state: null,
            ready: false,
            socket: null,
            deckValidationErrors: deck
                ? this.deckValidator.validateInternalDeck(deck.getDecklist(), { format: this.gameFormat, cardPool: this.cardPool })
                : {},
            deck,
            matchmakingSearchContext,
            reportedBugs: 0
        }));
        logger.info(`Lobby: creating username: ${user.getUsername()}, id: ${user.getId()} and adding to users list (${this.users.length} user(s))`, { lobbyId: this.id, userName: user.getUsername(), userId: user.getId() });
        this.gameChat.addMessage('{0} has created and joined the lobby', this.lobbyChatPlayer({ id: user.getId(), username: user.getUsername() }));

        // the user has a seat but no socket yet, so they count as connected only once their socket arrives
        this.recordUserActivity(user.getId());
    }

    /**
     * Gives the lobby's owner, seated by `create-lobby` before their client connects, {@link OwnerConnectWindowMs} to
     * connect. An owner who has not connected by then is let go as one whose connection dropped would be, and the lobby
     * with them if nobody else is in it.
     */
    public startOwnerConnectWindow(): void {
        const ownerId = this.lobbyOwnerId;
        Contract.assertTrue(this.hasPlayer(ownerId), `Lobby ${this.id} has no owner to wait for`);

        this.cancelOwnerConnectWindow();
        this.ownerConnectWindow = {
            userId: ownerId,
            task: this.buildSafeTimeout(() => {
                this.ownerConnectWindow = undefined;
                if (this.users.some((u) => u.id === ownerId && !u.socket)) {
                    logger.info(`Lobby: owner ${ownerId} did not connect within ${Lobby.OwnerConnectWindowMs / 1000}s, removing them`, { lobbyId: this.id, userId: ownerId });
                    this.server.removeUserWhoNeverConnected(this, ownerId);
                }
            }, Lobby.OwnerConnectWindowMs, 'Lobby: error removing an owner who never connected'),
        };
    }

    private cancelOwnerConnectWindow(userId?: string): void {
        if (this.ownerConnectWindow && (userId == null || this.ownerConnectWindow.userId === userId)) {
            this.ownerConnectWindow.task.cancel();
            this.ownerConnectWindow = undefined;
        }
    }

    public addSpectator(user: User, socket: Socket): void {
        const existingSpectator = this.spectators.find((s) => s.id === user.getId());
        const existingPlayer = this.users.find((s) => s.id === user.getId());
        if (existingPlayer) {
            // we remove the player and disconnect since the user should not come here
            this.removeUser(user.getId());
            socket.disconnect();
            return;
        }

        // Remove any existing lobby listeners if spectator already existed and reconnected
        if (socket.eventContainsListener('lobby')) {
            socket.removeEventsListeners(['lobby']);
        }

        // Limited lobby message handling for spectators
        socket.registerEvent('lobby', (socket, command, ...args) => this.onSpectatorLobbyMessage(socket, command, ...args));

        const countBefore = this.getSpectatorSummary().count;
        if (!existingSpectator) {
            this.spectators.push({
                id: user.getId(),
                username: user.getUsername(),
                socket,
                user: socket.user,
                state: 'connected'
            });

            // a spectator joining a game under way sees only the end of its log; one returning inside the grace window
            // keeps where theirs started
            if (this.game) {
                this.game.startMessageLogAt(user.getId(), SpectatorView.logStartForJoiningSpectator(this.game.messages));
            }
        } else {
            existingSpectator.state = 'connected';
            this.checkUpdateSocket(existingSpectator, socket);
        }

        const pushedToEveryone = this.onSpectatorCountMaybeChanged(countBefore);

        // between games a push reaches only the players, and during a game one made now has already sent this
        // spectator the game state
        if (!this.game) {
            this.sendLobbyStateToSpectator(socket);
        } else if (!pushedToEveryone) {
            this.sendGameStateToSpectator(socket, user.getId());
        }
        logger.info(`Lobby: adding spectator: ${user.getUsername()}, id: ${user.getId()} (${this.spectators.length} spectator(s))`, { lobbyId: this.id, userName: user.getUsername(), userId: user.getId() });
    }

    private checkUpdateSocket(user: LobbyUserWrapper | LobbySpectatorWrapper, socket: Socket): void {
        // clean up disconnect handlers on the old socket before removing it
        if (user.socket && user.socket.id !== socket.id) {
            user.socket.removeEventsListeners(['disconnect']);
            user.socket.disconnect();
        }
        user.socket = socket;
    }

    public removeSpectator(id: string): void {
        const spectator = this.spectators.find((s) => s.id === id);
        if (!spectator) {
            // TODO: re-add this if we want to start doing verbose logging
            // logger.info(`Attempted to remove spectator from Lobby ${this.id}, but they were not found`);
            return;
        }
        const countBefore = this.getSpectatorSummary().count;
        this.spectators = this.spectators.filter((s) => s.id !== id);
        logger.info(`Lobby: removing spectator: ${spectator.username}, id: ${spectator.id}. Spectator count = ${this.spectators.length}`, { lobbyId: this.id, userName: spectator.username, userId: spectator.id });
        this.onSpectatorCountMaybeChanged(countBefore);
    }

    public async addLobbyUserAsync(user: User, socket: Socket): Promise<void> {
        const existingUser = this.users.find((u) => u.id === user.getId());
        const existingSpectator = this.spectators.find((s) => s.id === user.getId());
        if (existingSpectator) {
            // we remove the spectator and disconnect since the user should not come here
            this.removeSpectator(user.getId());
            socket.disconnect();
            return Promise.resolve();
        }

        Contract.assertFalse(!existingUser && this.isFilled(), `Attempting to add user ${user.getId()} to lobby ${this.id}, but the lobby already has ${this.users.length} users`);

        // we check if listeners for the events already exist
        if (socket.eventContainsListener('game') || socket.eventContainsListener('lobby')) {
            socket.removeEventsListeners(['game', 'lobby']);
        }

        socket.registerEvent('game', (socket, command, ...args) => this.onGameMessage(socket, command, ...args));
        socket.registerEvent('lobby', (socket, command, ...args) => this.onLobbyMessage(socket, command, ...args));

        this.cancelOwnerConnectWindow(user.getId());

        if (existingUser) {
            existingUser.state = 'connected';
            this.checkUpdateSocket(existingUser, socket);
            logger.info(`Lobby: setting state to connected for existing user ${user.getId()} with socket id ${socket.id}`, { lobbyId: this.id, userName: user.getUsername(), userId: user.getId() });
        } else {
            this.users.push({
                id: user.getId(),
                username: user.getUsername(),
                state: 'connected',
                ready: false,
                socket,
                user: socket.user,
                reportedBugs: 0
            });
            logger.info(`Lobby: adding username: ${user.getUsername()}, id: ${user.getId()}, socket id: ${socket.id} to users list (${this.users.length} user(s))`, { lobbyId: this.id, userName: user.getUsername(), userId: user.getId() });
            this.gameChat.addMessage('{0} has joined the lobby', this.lobbyChatPlayer({ id: user.getId(), username: user.getUsername() }));
        }

        this.updateUserLastActivity(user.getId());

        // if the game is already going, send lobby and game state and stop here
        if (this.game) {
            this.sendLobbyState();
            this.sendGameState(this.game);
            return Promise.resolve();
        }

        if (this.matchmakingType === MatchmakingType.Quick) {
            if (!socket.eventContainsListener('requeue')) {
                socket.registerEvent(
                    'requeue',
                    () => {
                        if (!existingUser?.deck || !existingUser.deck.originalDeckList) {
                            logger.error(`Lobby: Cannot requeue user ${user.getId()} - no deck found`, { lobbyId: this.id, userId: user.getId() });
                            socket.send('connection_error', 'Unable to requeue: deck not found');
                            return;
                        }
                        this.server.requeueUser(
                            socket,
                            this.queueFormatKey,
                            user,
                            existingUser.deck.originalDeckList,
                            existingUser.matchmakingSearchContext?.preference
                        );
                    }
                );
            }

            if (this.matchingCountdownTask == null) {
                await this.quickLobbyCountdownAsync();
            }

            this.sendLobbyState();

            return Promise.resolve();
        }

        // do a check to make sure that the lobby owner is still registered in the lobby. if not, set the incoming user as the new lobby owner.
        if (this.server.getUserLobbyId(this.lobbyOwnerId) !== this.id) {
            logger.warn(`Lobby: owner ${this.lobbyOwnerId} is not in the lobby, setting new lobby owner to ${user.getId()}`, { lobbyId: this.id, userName: user.getUsername(), userId: user.getId() });
            this.removeUser(this.lobbyOwnerId);
            this.lobbyOwnerId = user.getId();
        }

        this.sendLobbyState();

        return Promise.resolve();
    }

    private quickLobbyCountdownAsync(remainingSeconds = Lobby.QuickLobbyCountdownStartSeconds) {
        if (remainingSeconds > -1) {
            this.matchingCountdownText = `Starts in ${remainingSeconds}`;
        } else if (remainingSeconds > -4) {
            this.matchingCountdownText = 'Waiting for opponent to connect...';

            if (this.users.length === 2 && this.users.every((u) => u.state === 'connected')) {
                return this.startNewGameAsync();
            }

            this.sendLobbyState(true);
        } else {
            logger.warn('Lobby: a matched player failed to connect within 3s, removing lobby and requeuing the players who did', { lobbyId: this.id });

            // whoever is not connected now has left the match, as one whose connection stayed down would have
            for (const user of this.users.filter((u) => u.state !== 'connected')) {
                this.server.removePlayerWhoLeftMatch(this, user.id);
            }
            this.handleMatchmakingDisconnect();
            return Promise.resolve();
        }

        this.matchingCountdownTask =
            this.buildSafeTimeout(() => this.quickLobbyCountdownAsync(remainingSeconds - 1), Lobby.QuickLobbyCountdownTickMs, 'Lobby: error during quick lobby countdown');

        this.sendLobbyState(true);
        return Promise.resolve();
    }

    /**
     * The `setReadyStatus` command, from the lobby page: before a game, and between games. From a set's second game, the
     * lobby starts the next game once both players are ready.
     */
    private async setReadyStatus(socket: Socket, ...args) {
        rejectCommandUnless(args.length === 1 && typeof args[0] === 'boolean', CommandRejectionReason.InvalidArguments, 'the ready status is not a boolean');
        rejectCommandUnless(this.game == null, CommandRejectionReason.NotAllowed, 'the lobby has a game');
        rejectCommandUnless(!this.isBo3SetDecided, CommandRejectionReason.NotAllowed, 'the set has ended');
        const currentUser = this.users.find((u) => u.id === socket.user.getId());
        if (!currentUser) {
            return;
        }
        // a player readies with a deck a game can start with; one with no deck yet is told so when the game is started
        rejectCommandUnless(
            !args[0] || !currentUser.deck || !Lobby.blocksGameStart(this.validateLobbyDeck(currentUser.deck)),
            CommandRejectionReason.NotAllowed,
            'the deck cannot start a game'
        );
        currentUser.ready = args[0];
        logger.info(`Lobby: user ${currentUser.username} set ready status: ${args[0]}`, { lobbyId: this.id, userName: currentUser.username, userId: currentUser.id });
        this.gameChat.addAlert(AlertType.ReadyStatus, `{0} is ${args[0] ? 'ready to start' : 'not ready to start'}`, this.lobbyChatPlayer(currentUser));
        this.updateUserLastActivity(currentUser.id);

        // For Bo3 games after game 1, manage the lobby ready timer based on ready state
        this.manageBo3LobbyReadyTimer();

        // For Bo3 games after game 1, automatically start when both players are ready
        if (
            this.winHistory.gamesToWinMode === GamesToWinMode.BestOfThree &&
            this.winHistory.currentGameNumber > 1 &&
            this.users.length === 2 &&
            this.users.every((u) => u.ready)
        ) {
            await this.startNewGameAsync();
        }
    }

    /**
     * Manages the Bo3 lobby ready timer based on player ready state.
     * - Starts the timer when the first player readies up
     * - Stops the timer if both players become unready
     * - Timer duration is dynamic: default 30s, but guarantees minimum 60s from lobby load
     */
    private manageBo3LobbyReadyTimer(): void {
        if (
            this.winHistory.gamesToWinMode !== GamesToWinMode.BestOfThree ||
            this.winHistory.currentGameNumber <= 1 ||
            !this.bo3LobbyReadyTimer
        ) {
            return;
        }

        const readyCount = this.users.filter((u) => u.ready).length;

        if (readyCount === 0 && this.bo3LobbyReadyTimer.isRunning) {
            // Both players unready - stop the timer
            this.bo3LobbyReadyTimer.stop();
            this.gameChat.addAlert(AlertType.Notification, 'Timer stopped. It will be reset when a player is ready.');
            logger.info('Lobby: Bo3 lobby ready timer stopped - no players ready', { lobbyId: this.id });
        } else if (readyCount === 1 && !this.bo3LobbyReadyTimer.isRunning) {
            // First player ready - calculate dynamic timer duration
            // Default: 30 seconds, but guarantee minimum 120 seconds from lobby load
            const defaultDurationSeconds = 30;
            const minimumTotalSeconds = 120;
            const elapsedSeconds = this.bo3LobbyLoadedAt
                ? Math.floor((this.scheduler.now() - this.bo3LobbyLoadedAt.getTime()) / 1000)
                : 0;
            const timerDurationSeconds = Math.max(defaultDurationSeconds, minimumTotalSeconds - elapsedSeconds);

            this.bo3LobbyReadyTimer.start(timerDurationSeconds);
            this.gameChat.addAlert(AlertType.Warning, `Timer started because a player has readied. Both players must be readied within ${timerDurationSeconds} seconds.`);
            logger.info(`Lobby: Bo3 lobby ready timer started with ${timerDurationSeconds}s - first player ready`, { lobbyId: this.id, elapsedSeconds, timerDurationSeconds });
        }

        this.sendLobbyState();
    }

    private sendChatMessage(socket: Socket, ...args) {
        const existingUser = this.users.find((u) => u.id === socket.user.getId());
        Contract.assertNotNullLike(existingUser, `Unable to find user with id ${socket.user.getId()} in lobby ${this.id}`);
        rejectCommandUnless(
            args.length === 1 && isChatMessage(args[0]),
            CommandRejectionReason.InvalidArguments,
            `the chat message is not a string of at most ${maxChatMessageLength} characters`
        );
        if (!existingUser || !this.checkUserCanChat(existingUser.id, 'lobby chat message')) {
            return;
        }

        this.gameChat.addChatMessage(existingUser, args[0]);
        this.sendLobbyState();
    }

    private muteChat(socket: Socket): void {
        this.userWhoMutedChat = socket.user.getId();
        this.sendLobbyState();
    }

    private requestRematch(socket: Socket, ...args: any[]): void {
        rejectCommandUnless(args.length === 1 && EnumHelpers.isEnumValue(args[0], RematchMode), CommandRejectionReason.InvalidArguments, 'not a rematch mode');
        const mode: RematchMode = args[0];
        rejectCommandUnless(!this.hasGameInProgress, CommandRejectionReason.NotAllowed, 'a game is in progress');
        rejectCommandUnless(this.rematchRequest == null, CommandRejectionReason.NotAllowed, 'a rematch has already been asked for');

        // Validate mode transitions based on current game mode
        switch (this.gamesToWinMode) {
            case GamesToWinMode.BestOfOne:
                rejectCommandUnless(
                    mode === RematchMode.Regular || mode === RematchMode.Reset || mode === RematchMode.Bo1ConvertToBo3,
                    CommandRejectionReason.NotAllowed,
                    'that kind of rematch is not offered after a best-of-one game'
                );
                // the lobby has none before its first game, and between a rematch's acceptance and the game it starts
                rejectCommandUnless(this.game != null, CommandRejectionReason.NotAllowed, 'the lobby has no game to follow');
                // a quick rematch keeps the lobby as it is, where every other rematch makes a matched lobby a public one
                rejectCommandUnless(
                    mode !== RematchMode.Reset || this.matchmakingType !== MatchmakingType.Quick,
                    CommandRejectionReason.NotAllowed,
                    'a quick rematch is not offered after a quick match'
                );
                rejectCommandUnless(
                    mode !== RematchMode.Bo1ConvertToBo3 || isBestOfThreeFormat(this.format),
                    CommandRejectionReason.NotAllowed,
                    'this format is not played as a best-of-three set'
                );
                rejectCommandUnless(
                    mode !== RematchMode.Bo1ConvertToBo3 || this.mayBecomeBestOfThree,
                    CommandRejectionReason.NotAllowed,
                    'a public best-of-three set needs a signed-in player'
                );
                break;
            case GamesToWinMode.BestOfThree:
                // Bo3 mode - only NewBo3 is allowed for rematch (regular/reset should use proceedToNextBo3Game)
                rejectCommandUnless(mode === RematchMode.NewBo3, CommandRejectionReason.NotAllowed, 'only a new set is offered after a best-of-three set');
                // a set can end in the lobby between its games, where there is no game
                rejectCommandUnless(this.isBo3SetDecided, CommandRejectionReason.NotAllowed, 'a new set is offered once the set has ended');
                break;
            default:
                Contract.fail(`Unknown games to win mode: ${this.gamesToWinMode}`);
        }

        const user = this.getUser(socket.user.getId());

        this.rematchRequest = {
            initiator: user.id,
            mode,
        };
        logger.info(`Lobby: user ${socket.user.getId()} requested a rematch (${mode})`, { lobbyId: this.id, userName: user.username, userId: user.id });

        let alertMessage: string;
        switch (mode) {
            case RematchMode.Reset:
                alertMessage = '{0} has requested a quick rematch!';
                break;
            case RematchMode.Bo1ConvertToBo3:
                alertMessage = '{0} has requested to convert to a best-of-three match!';
                break;
            case RematchMode.NewBo3:
                alertMessage = '{0} has requested a new best-of-three match!';
                break;
            case RematchMode.Regular:
                alertMessage = '{0} has requested a rematch!';
                break;
            default:
                Contract.fail(`Unknown rematch mode: ${mode}`);
        }

        if (this.game) {
            this.game.addAlert(AlertType.Notification, alertMessage, this.game.getPlayerById(user.id));
        } else {
            this.gameChat.addAlert(AlertType.Notification, alertMessage, this.lobbyChatPlayer(user));
        }
        this.sendLobbyState();
    }

    /** The `rematch` command: a player accepts the rematch the other player asked for, once no game is in progress. */
    private rematch(socket: Socket) {
        rejectCommandUnless(!this.hasGameInProgress, CommandRejectionReason.NotAllowed, 'a game is in progress');
        rejectCommandUnless(this.rematchRequest != null, CommandRejectionReason.NotAllowed, 'no rematch has been asked for');
        rejectCommandUnless(this.rematchRequest.initiator !== socket.user.getId(), CommandRejectionReason.NotAllowed, 'a rematch is accepted by the other player');

        const mode = this.rematchRequest.mode;

        // Clear the rematch request and reset the game.
        this.rematchRequest = null;
        this.replaceGame(null);
        if (this.matchmakingType === MatchmakingType.Quick) {
            this.matchmakingType = MatchmakingType.PublicLobby;
        }

        // Handle win history based on rematch mode
        switch (mode) {
            case RematchMode.Bo1ConvertToBo3: {
                // Convert Bo1 to Bo3, using previous winner as first game result
                Contract.assertTrue(this.winHistory.gamesToWinMode === GamesToWinMode.BestOfOne, 'Cannot convert to Bo3 from non-Bo1 mode');
                const previousWinnerId = this.winHistory.lastWinnerId;
                this.initializeBo3History(previousWinnerId);

                // with the game played as the set's first, its players are the set's, and the lobby before its second
                // game opens now, as it does when a set moves on
                if (previousWinnerId) {
                    this.recordSetPlayers();
                    this.bo3LobbyLoadedAt = this.scheduler.currentDate();
                }
                break;
            }
            case RematchMode.NewBo3:
                // Start a fresh Bo3 set
                this.initializeBo3History();
                this.resetSideboards();
                break;
            case RematchMode.Regular:
            case RematchMode.Reset:
                // Keep existing win history mode (Bo1 stays Bo1)
                // For Bo1, lastWinnerId is already set by handleGameEnd
                // Clear Bo3 confirmation tracking since we're staying in Bo1
                this.bo3NextGameConfirmedBy = undefined;
                break;
            default:
                Contract.fail(`Unknown rematch mode: ${mode}`);
        }

        // a player can still be ready here: one who readied between a set's games, before the set was conceded there
        this.users.forEach((user) => {
            user.ready = false;
        });
        this.sendLobbyState();
    }

    /**
     * The `proceedToNextBo3Game` command: the sender confirms going on to the set's next game, once a game of the set has
     * ended. The set moves on when both players have confirmed. The winner is determined server-side from the game state.
     */
    private proceedToNextBo3Game(socket: Socket): void {
        rejectCommandUnless(this.gamesToWinMode === GamesToWinMode.BestOfThree, CommandRejectionReason.NotAllowed, 'the lobby is not playing a best-of-three set');
        rejectCommandUnless(this.game != null, CommandRejectionReason.NotAllowed, 'the lobby has no game');
        rejectCommandUnless(this.game.isEnded, CommandRejectionReason.NotAllowed, 'the game has not ended');
        rejectCommandUnless(!this.isBo3SetDecided, CommandRejectionReason.NotAllowed, 'the set has ended');
        Contract.assertNotNullLike(this.bo3NextGameConfirmedBy, 'Bo3 confirmation tracking not initialized');

        const userId = socket.user.getId();
        rejectCommandUnless(!this.bo3NextGameConfirmedBy.has(userId), CommandRejectionReason.NotAllowed, 'the player has already confirmed');
        const user = this.getUser(userId);

        // Add this user to the confirmed set
        this.bo3NextGameConfirmedBy.add(userId);
        logger.info(`Lobby: user ${user.username} confirmed proceeding to next Bo3 game`, { lobbyId: this.id, userName: user.username, userId: user.id });

        // Send game message so opponent can see this player confirmed
        this.game.addMessage('{0} is ready to proceed to the next game.', this.game.getPlayerById(userId));

        // Check if both players have confirmed
        if (this.bo3NextGameConfirmedBy.size >= 2) {
            this.transitionToNextBo3Game('Both players confirmed');
        } else {
            this.gameChat.addAlert(AlertType.Notification, '{0} is ready for the next game.', this.lobbyChatPlayer(user));
            this.sendLobbyState();

            // the game's chat, which the end-of-game screen shows, carries the message only once the game state is sent
            this.sendGameState(this.game);
        }
    }

    /**
     * The `concedeBo3` command: the sender concedes the set, and the game being played if there is one. Taken once the
     * set's first game has begun, and until the set has ended.
     */
    private concedeBo3(socket: Socket): void {
        rejectCommandUnless(this.gamesToWinMode === GamesToWinMode.BestOfThree, CommandRejectionReason.NotAllowed, 'the lobby is not playing a best-of-three set');
        rejectCommandUnless(this.hasBo3SetStarted, CommandRejectionReason.NotAllowed, 'the set has not started');
        rejectCommandUnless(!this.isBo3SetDecided, CommandRejectionReason.NotAllowed, 'the set has ended');

        this.concedeBo3ByUserId(socket.user.getId());
    }

    /** The player with id `userId` concedes the set, and the game being played if there is one. */
    private concedeBo3ByUserId(userId: string): void {
        this.forfeitBo3Set(userId);

        // a game being played is conceded too, including one an undo past its end has taken back into play; one that has
        // ended cannot be taken back any more, since the set would go on after its result
        if (this.hasGameInProgress) {
            this.game.concede(userId);
        } else {
            this.game?.blockUndoPastEnd();
        }

        if (this.game) {
            this.sendGameState(this.game);
        }
        this.sendLobbyState();
    }

    /**
     * Has the player with id `userId` give up the set, by conceding it, leaving it, or running out of time in one of its
     * games: records that as the set's result, unless it already has one, and says so in the chat. It sends nothing, and
     * leaves a game being played running: the caller ends that game next, as a loss for this player and for its own reason,
     * so that the game's end finds the set over.
     */
    private forfeitBo3Set(userId: string): void {
        Contract.assertTrue(this.winHistory.gamesToWinMode === GamesToWinMode.BestOfThree, 'Only a best-of-three set can be forfeited');

        const user = this.getUser(userId);

        // against an opponent who has won a game already, losing the one being played loses the set, and its end records that
        const opponentHasWon = this.winHistory.winnerIdsInOrder.some((winnerId) => winnerId !== 'draw' && winnerId !== userId);
        if (!this.hasGameInProgress || !opponentHasWon) {
            this.recordBo3SetEnd({ endedReason: Bo3SetEndedReason.Concede, concedingPlayerId: userId });
        }

        if (this.game) {
            this.game.gameChat.addMessage('{0} concedes the best-of-three set', this.game.getPlayerById(userId));
        } else {
            this.gameChat.addMessage('{0} has conceded the set.', this.lobbyChatPlayer(user));
        }

        logger.info(`Lobby: user ${user.username} forfeited the Bo3 set`, { lobbyId: this.id, userName: user.username, userId: user.id });
    }

    private resetSideboards() {
        for (const user of this.users) {
            if (user.deck) {
                user.deck.resetSideboard();
            }
        }
    }

    /**
     * Records the result of the current game into win history.
     * Reads winner from game.winnerNames (server-authoritative).
     * @param gamesToWinMode The game mode to record the result for
     */
    private recordGameResult(gamesToWinMode: GamesToWinMode): void {
        Contract.assertNotNullLike(this.game, 'Cannot record game result when no game exists');
        Contract.assertTrue(this.winHistory.gamesToWinMode === gamesToWinMode, `recordGameResult called with ${gamesToWinMode} but winHistory is ${this.winHistory.gamesToWinMode}`);

        this.latestGameInitiativeChooserId = this.game.initiativeChooser?.id;

        const winnerNames = this.game.winnerNames;
        let winnerId: string | 'draw' | null = null;

        if (winnerNames.length > 1) {
            // Draw - both players' names are in winnerNames
            winnerId = 'draw';
        } else if (winnerNames.length === 1) {
            // Single winner - find the player ID by name
            const winnerName = winnerNames[0];
            const winner = this.game.getPlayers().find((p) => p.name === winnerName);
            Contract.assertNotNullLike(winner, `Could not find player with name ${winnerName}`);
            winnerId = winner.id;
        }

        switch (gamesToWinMode) {
            case GamesToWinMode.BestOfOne: {
                Contract.assertTrue(this.winHistory.gamesToWinMode === GamesToWinMode.BestOfOne);
                if (winnerId) {
                    this.winHistory.lastWinnerId = winnerId;
                    logger.info(`Lobby: Bo1 game ${winnerId === 'draw' ? 'ended in a draw' : `won by ${winnerId}`}`, { lobbyId: this.id });
                } else {
                    logger.warn('Lobby: Game finished but no winner names recorded', { lobbyId: this.id });
                }
                break;
            }
            case GamesToWinMode.BestOfThree: {
                Contract.assertTrue(this.winHistory.gamesToWinMode === GamesToWinMode.BestOfThree);
                if (winnerId) {
                    this.winHistory.winnerIdsInOrder.push(winnerId);
                    logger.info(`Lobby: Bo3 game ${this.winHistory.winnerIdsInOrder.length} ${winnerId === 'draw' ? 'ended in a draw' : `won by ${winnerId}`}`, { lobbyId: this.id });
                } else {
                    Contract.fail('Game finished but no winner names recorded');
                }
                break;
            }
            default:
                Contract.fail(`Unknown games to win mode: ${gamesToWinMode}`);
        }
    }

    private changeDeck(socket: Socket, ...args) {
        this.changeDeckForUser(socket.user.getId(), args[0]);
    }

    /**
     * Applies a deck-change for the given user in this lobby. Used by both the
     * `changeDeck` socket handler and the lobby-scoped REST endpoint
     * (`POST /api/lobby/:lobbyId/change-deck`). Throws if the lobby is in a
     * Bo3 game ≥ 2 state where deck-changes are disallowed, or if the user is
     * ready, since their deck was checked as they readied; callers should
     * translate that to an appropriate user-facing error.
     */
    public changeDeckForUser(userId: string, deck: ISwuDbFormatDecklist): IDeckValidationFailures | undefined {
        // Changing decks is not allowed after game 1 in a Bo3 set
        if (this.winHistory.gamesToWinMode === GamesToWinMode.BestOfThree && this.winHistory.currentGameNumber >= 2) {
            throw new Error('Changing decks is not allowed after game 1 in a Bo3 set');
        }

        const activeUser = this.users.find((u) => u.id === userId);
        Contract.assertNotNullLike(activeUser, `Lobby.changeDeckForUser: user ${userId} not found in lobby ${this.id}`);

        if (activeUser.ready) {
            throw new Error('Changing decks is not allowed while ready');
        }

        // we check if the deck is valid.
        const validationProperties: IDeckValidationProperties = { format: this.gameFormat, cardPool: this.cardPool };
        activeUser.importDeckValidationErrors = this.deckValidator.validateSwuDbDeck(deck, validationProperties);

        // Determine which failures block accepting this deck as the active (playable) deck.
        // Quick lobbies auto-start with no editing step, so the deck must be immediately legal;
        // editable lobbies allow an in-progress deck since game start re-validates size.
        const blockingErrors = this.matchmakingType === MatchmakingType.Quick
            ? activeUser.importDeckValidationErrors
            : DeckValidator.filterOutSideboardingErrors(activeUser.importDeckValidationErrors);
        if (Object.keys(blockingErrors).length === 0) {
            activeUser.deck = new Deck(deck, this.cardDataGetter);
            activeUser.deckValidationErrors = this.deckValidator.validateInternalDeck(
                activeUser.deck.getDecklist(),
                validationProperties
            );

            // Track deck change for Bo1 first player selection
            if (this.winHistory.gamesToWinMode === GamesToWinMode.BestOfOne) {
                this.winHistory.deckChangedSinceLastGame = true;
            }
        }
        logger.info(`Lobby: user ${activeUser.username} changing deck`, { lobbyId: this.id, userName: activeUser.username, userId: activeUser.id });

        this.updateUserLastActivity(activeUser.id);

        return activeUser.importDeckValidationErrors;
    }

    /**
     * The `updateDeck` command: moves a copy of a card between the sender's deck and sideboard, on the lobby page while
     * the sender is not ready. A matched lobby's decks are fixed until its first game, and a set's until its second.
     */
    private updateDeck(socket: Socket, ...args) {
        // Sideboarding is only allowed after game 1 in a Bo3 set
        rejectCommandUnless(
            !(this.winHistory.gamesToWinMode === GamesToWinMode.BestOfThree && this.winHistory.currentGameNumber <= 1),
            CommandRejectionReason.NotAllowed,
            'sideboarding is not allowed before game 2 of a best-of-three set'
        );
        rejectCommandUnless(
            this.matchmakingType !== MatchmakingType.Quick || this.hasStartedGame(),
            CommandRejectionReason.NotAllowed,
            'a matched lobby\'s decks are fixed until its first game'
        );

        const source = args[0];
        const cardId = args[1];

        rejectCommandUnless(EnumHelpers.isEnumValue(source, DecklistSection), CommandRejectionReason.InvalidArguments, 'the list is neither the deck nor the sideboard');

        const user = this.getUser(socket.user.getId());
        rejectCommandUnless(!user.ready, CommandRejectionReason.NotAllowed, 'the sender is ready');
        const userDeck = user.deck;
        rejectCommandUnless(userDeck != null, CommandRejectionReason.NotAllowed, 'the sender has no deck');
        rejectCommandUnless(userDeck.hasCopyIn(source, cardId), CommandRejectionReason.InvalidArguments, 'the card has no copy in that list');

        if (source === DecklistSection.Deck) {
            userDeck.moveToSideboard(cardId);
        } else {
            userDeck.moveToDeck(cardId);
        }
        // check deck for deckValidationErrors
        user.deckValidationErrors = this.validateLobbyDeck(userDeck);
        // we need to clear any importDeckValidation errors otherwise they can persist
        user.importDeckValidationErrors = null;

        logger.info(`Lobby: user ${user.username} updating deck`, { lobbyId: this.id, userName: user.username, userId: user.id });

        this.updateUserLastActivity(user.id);
    }

    private typingState(socket: Socket, isTyping: boolean) {
        rejectCommandUnless(typeof isTyping === 'boolean', CommandRejectionReason.InvalidArguments, 'the typing state is not a boolean');

        const userId = socket.user.getId();
        if (isTyping && !this.checkUserCanChat(userId, 'typing state')) {
            return;
        }

        this.gameChat.setTypingState(userId, isTyping);
    }

    private getUser(id: string) {
        const user = this.users.find((u) => u.id === id);
        Contract.assertNotNullLike(user, `Unable to find user with id ${id} in lobby ${this.id}`);
        return user;
    }

    /**
     * Names a user in a lobby chat message as a player part, the way the engine names a `Player` in the game
     * chat. Pass it for a `{0}` placeholder rather than writing the username into the text, so that a client
     * can show the player by seat to someone who should not see their name.
     */
    private lobbyChatPlayer(user: Pick<LobbyUserWrapper, 'id' | 'username'>): IChatPlayer {
        return { id: user.id, name: user.username, type: ChatObjectType.Player };
    }

    public setUserDisconnected(id: string, socketId: string): void {
        const user = this.users.find((u) => u.id === id);
        if (user) {
            if (user.socket.id !== socketId) {
                return;
            }

            user.state = 'disconnected';
            this.gameChat.setTypingState(id, false);
            logger.info(`Lobby: setting user ${user.username} to disconnected on socket id ${socketId}`, { lobbyId: this.id, userName: user.username, userId: user.id });
        }

        const spectator = this.spectators.find((u) => u.id === id);
        if (spectator) {
            if (spectator.socket.id !== socketId) {
                return;
            }

            const countBefore = this.getSpectatorSummary().count;
            spectator.state = 'disconnected';
            logger.info(`Lobby: setting spectator ${spectator.username} to disconnected on socket id ${socketId}`, { lobbyId: this.id, userName: spectator.username, userId: spectator.id });
            this.onSpectatorCountMaybeChanged(countBefore);
        }
    }

    /**
     * Whether a game has started in the lobby: from its first game's start on, including between games (a rematch's, or a
     * set's), when it has none. Such a lobby takes no new players, and a spectator may still be let in.
     */
    public hasStartedGame(): boolean {
        return this.gameStarted;
    }

    public setLobbyOwner(id: string): void {
        this.lobbyOwnerId = id;
    }

    public getGamePreview() {
        if (!this.game) {
            return null;
        }
        try {
            if (this.users.length !== 2) {
                return null;
            }
            const player1 = this.users[0];
            const player2 = this.users[1];

            return {
                id: this.id,
                isPrivate: this.isPrivate,
                allowSpectators: this.spectationAllowed,
                player1Leader: player1.deck.leader,
                player1SecondLeader: player1.deck.secondLeader,
                player1Base: player1.deck.base,
                player2Leader: player2.deck.leader,
                player2SecondLeader: player2.deck.secondLeader,
                player2Base: player2.deck.base,
                format: this.gameFormat,
                cardPool: this.cardPool,
                gamesToWinMode: this.gamesToWinMode,
            };
        } catch (error) {
            logger.error('Lobby: error retrieving lobby game data',
                { error: { message: error.message, stack: error.stack }, lobbyId: this.id });
            return null;
        }
    }

    public isDisconnected(id: string, socketId: string): boolean {
        const user = this.users.find((u) => u.id === id);
        if (user) {
            return user.socket?.id === socketId && user.state === 'disconnected';
        }
        const spectator = this.spectators.find((u) => u.id === id);
        return spectator?.socket?.id === socketId && spectator?.state === 'disconnected';
    }

    public isFilled(): boolean {
        return this.users.length >= 2;
    }

    public hasConnectedPlayer(): boolean {
        return this.users.some((u) => u.state === 'connected');
    }

    public removeUser(id: string): void {
        const user = this.users.find((u) => u.id === id);
        if (user) {
            this.gameChat.addMessage('{0} has left the lobby', this.lobbyChatPlayer(user));
        } else {
            return;
        }

        // If we're in a Bo3 set and game 1 has started, the leaving player forfeits the set (before removing them). A game
        // being played ends below, once they are gone.
        // Players can freely leave before game 1 starts without forfeiting the set
        if (this.winHistory.gamesToWinMode === GamesToWinMode.BestOfThree && !this.winHistory.setEndResult && this.hasBo3SetStarted) {
            this.forfeitBo3Set(id);
        }

        // Record matchmaking entry for quick match to prevent immediate rematches (before removing user)
        this.tryRecordExpiringMatchmakingEntry(id);

        this.cancelOwnerConnectWindow(id);

        if (this.lobbyOwnerId === id) {
            const newOwner = this.users.find((u) => u.id !== id);
            this.lobbyOwnerId = newOwner?.id;
        }
        this.users = this.users.filter((u) => u.id !== id);

        // a rematch is between the two players who were here when it was asked for
        this.rematchRequest = null;

        logger.info(`Lobby: removing user ${user.username}, id: ${user.id}. User list size = ${this.users.length}`, { lobbyId: this.id, userName: user.username, userId: user.id });

        if (this.game) {
            this.game.addMessage('{0} has left the game', this.game.getPlayerById(id));
            const otherPlayer = this.users.find((u) => u.id !== id);
            if (otherPlayer) {
                this.game.endGame(this.game.getPlayerById(otherPlayer.id), GameEndReason.PlayerLeft);
            }
            this.sendGameState(this.game);
        }

        if (!this.game) {
            this.checkIncrementUsersLeftCount();
        }

        this.sendLobbyState();
    }

    private checkIncrementUsersLeftCount() {
        this.usersLeftCount++;
        if (this.usersLeftCount > 4) {
            const minutesSinceLobbyCreation = Math.floor((this.scheduler.now() - this.lobbyCreateTime.getTime()) / 1000 / 60);

            if (minutesSinceLobbyCreation >= 5) {
                logger.warn(`Lobby: cleaning lobby ${this.id} after more than 5 minutes of inactivity and 5 users left`, { lobbyId: this.id });
                this.server.removeLobby(this, 'Lobby timed out');
            }
        }
    }


    public isEmpty(): boolean {
        return this.users.length === 0;
    }

    /** Whether the user has lost their connection to this lobby (e.g. closed the tab) while no other player is in it */
    public isAbandonedBy(userId: string): boolean {
        return this.users.length === 1 && this.users[0].id === userId && this.users[0].state === 'disconnected';
    }

    /**
     * Records a matchmaking entry if this is a quick match, to prevent immediate rematches.
     * Uses the current time as the entry timestamp.
     */
    private tryRecordExpiringMatchmakingEntry(leavingPlayerId: string): void {
        if (this.matchmakingType !== MatchmakingType.Quick) {
            return;
        }

        const otherPlayer = this.users.find((u) => u.id !== leavingPlayerId);
        if (!otherPlayer) {
            return;
        }

        this.server.recordExpiringMatchmakingEntry(leavingPlayerId, otherPlayer.id, this.scheduler.now());
    }

    /**
     * Makes `game` the lobby's game (or leaves it with none), disposing of the one it had, so that nothing the old game
     * scheduled can act on the lobby afterwards.
     */
    private replaceGame(game: Game | null): void {
        if (this.game && this.game !== game) {
            this.game.dispose();
        }
        this.game = game;
        if (game) {
            this.gameStarted = true;
            this.spectatorView = SpectatorView.of(game);

            // whoever is already watching when a game begins sees all of it
            for (const spectator of this.spectators) {
                game.startMessageLogAt(spectator.id, 0);
            }
        }
    }

    public cleanLobby(): void {
        this.clearBo3TransitionTimer();
        this.bo3LobbyReadyTimer?.stop();

        // the quick-lobby countdown reschedules itself every second, so it has to be stopped here or
        // it keeps firing against an emptied lobby after cleanup
        if (this.matchingCountdownTask) {
            this.matchingCountdownTask.cancel();
            this.matchingCountdownTask = undefined;
        }

        this.spectatorSummaryCooldownTask?.cancel();
        this.spectatorSummaryCooldownTask = undefined;
        this.spectatorSummaryPushPending = false;

        this.cancelOwnerConnectWindow();

        this.replaceGame(null);
        this.users = [];
        this.spectators = [];
        logger.info('Lobby: cleaning lobby', { lobbyId: this.id });
    }

    /** Sets up the lobby's game from `testSetupData`, a board in the `setupTestAsync` schema, played as `options` say. */
    public async startTestGameAsync(
        testSetupData: any,
        player1Info: Pick<IUser, 'id' | 'username'>,
        player2Info: Pick<IUser, 'id' | 'username'>,
        options: IScriptedGameOptions = {}
    ) {
        // cardPool and the undo mode are lobby settings, not board-setup options, so they are not passed on to the test
        // harness. The game runs the undo mode its lobby reports: `options.undoMode`, or else request mode for a setup
        // that asks for undo confirmation (`enableConfirmationToUndo`, as a setup file for `start-test-game` may), or else free
        const { cardPool, enableConfirmationToUndo, ...setupData } = testSetupData;
        const undoMode = options.undoMode ?? (enableConfirmationToUndo === true ? UndoMode.Request : UndoMode.Free);
        if (setupData.autoSingleTarget == null) {
            setupData.autoSingleTarget = false;
        }

        // Only a setup that pins a format gets its "name a card" options filtered, matching real games in that format
        const legalCardTitles = setupData.format != null
            ? this.deckValidator.getLegalCardTitles(this.gameFormat, this.cardPool)
            : undefined;

        Contract.assertNotNullLike(this.testGameBuilder, 'Attempting to start a test game but local test tools were not found');

        // TODO to address this a refactor and change router to lobby
        // eslint-disable-next-line
        const router = this;

        const game: Game = await this.testGameBuilder.setUpTestGameAsync(
            setupData,
            this.cardDataGetter,
            router,
            player1Info,
            player2Info,
            undoMode,
            legalCardTitles,
            options.actionTimers
                ? {
                    useActionTimer: true,
                    scheduler: this.scheduler,
                    // the board is set up before the lobby holds the game, so nothing is pushed until it does
                    pushUpdate: () => {
                        if (this.game) {
                            this.sendGameState(this.game);
                        }
                    },
                    onBo3SetForfeit: this.buildBo3SetForfeitHandler(),
                }
                : undefined
        );

        this.undoMode = undoMode;
        this.replaceGame(game);
        this.recordSetPlayersAtFirstGame();
        this.recordScriptedEarlierSetGames(options.earlierSetGames ?? [], player1Info.id, player2Info.id);

        for (const player of this.game.getPlayers()) {
            const userWrapper = this.getUser(player.user.id);
            userWrapper.deck = player.lobbyDeck;

            logger.info(`Test deck synchronized for user: ${userWrapper.username}`);
        }
    }

    /**
     * Makes a scripted set game, whose players are recorded as the set's first game's are, the set's game after `results`
     * ({@link IScriptedGameOptions.earlierSetGames}): they go into the set's score, and the game number follows them.
     */
    private recordScriptedEarlierSetGames(results: ScriptedSetGameResult[], player1Id: string, player2Id: string): void {
        if (results.length === 0) {
            return;
        }
        Contract.assertTrue(this.winHistory.gamesToWinMode === GamesToWinMode.BestOfThree, 'a scripted game has earlier games only in a set');

        const winnerIds = results.map((result) => {
            switch (result) {
                case ScriptedSetGameResult.Player1Won:
                    return player1Id;
                case ScriptedSetGameResult.Player2Won:
                    return player2Id;
                case ScriptedSetGameResult.Draw:
                    return 'draw';
                default:
                    Contract.fail(`Unknown scripted set game result: ${result}`);
            }
        });
        Contract.assertFalse(
            Object.values(this.countWinsPerPlayer(winnerIds)).some((wins) => wins >= 2),
            `the earlier games ${results.join(', ')} decide the set, which a scripted game must leave undecided`
        );

        this.winHistory.winnerIdsInOrder = winnerIds;
        this.winHistory.currentGameNumber = winnerIds.length + 1;
    }

    /**
     * The `startGameAsync` command. With no game in the lobby, its owner starts one once both players are ready. After a
     * game, the player who did not ask for a quick rematch accepts it with this, which starts the next game at once.
     * Nothing starts a game while one is being played.
     */
    private async startGameAsync(socket: Socket): Promise<void> {
        const userId = socket.user.getId();
        rejectCommandUnless(!this.hasGameInProgress, CommandRejectionReason.NotAllowed, 'a game is in progress');

        if (this.game) {
            rejectCommandUnless(
                this.rematchRequest?.mode === RematchMode.Reset && this.rematchRequest.initiator !== userId,
                CommandRejectionReason.NotAllowed,
                'after a game, only the opponent of the player who asked for a quick rematch starts the next one'
            );
        } else {
            rejectCommandUnless(userId === this.lobbyOwnerId, CommandRejectionReason.NotAllowed, 'only the lobby owner starts a game');
            rejectCommandUnless(this.users.length === 2 && this.users.every((u) => u.ready), CommandRejectionReason.NotAllowed, 'both players must be ready');
        }

        await this.startNewGameAsync();
    }

    /**
     * As a set's first game starts, records its players ({@link recordSetPlayers}). Both ways a lobby's game starts call it:
     * {@link startNewGameAsync} and a scripted game's {@link startTestGameAsync}.
     */
    private recordSetPlayersAtFirstGame(): void {
        if (this.winHistory.gamesToWinMode === GamesToWinMode.BestOfThree && this.winHistory.currentGameNumber === 1) {
            this.recordSetPlayers();
        }
    }

    /**
     * Records the lobby's players as its set's, so the set's score names both of them even after one has left: as the set's
     * first game starts, or as a best-of-one game becomes its first.
     */
    private recordSetPlayers(): void {
        Contract.assertTrue(this.winHistory.gamesToWinMode === GamesToWinMode.BestOfThree);

        this.winHistory.playerNames = {};
        for (const user of this.users) {
            this.winHistory.playerNames[user.id] = user.username;
        }
    }

    /**
     * What a game calls when one of its players runs out of time, in a set, before it ends for that reason: that player
     * forfeits the set. None in best of one. Only the lobby's current game decides anything; a stale one's call changes
     * nothing.
     */
    private buildBo3SetForfeitHandler(): ((losingPlayerId: string, game: Game) => void) | undefined {
        if (this.gamesToWinMode !== GamesToWinMode.BestOfThree) {
            return undefined;
        }

        return (losingPlayerId: string, game: Game) => {
            if (game === this.game) {
                this.forfeitBo3Set(losingPlayerId);
            }
        };
    }

    /** Starts a new game in the lobby, in place of any it had. Every way a game starts comes through here. */
    private async startNewGameAsync() {
        // Authoritative deck-size gate. Various flows allow an undersized/oversized deck to be held
        // while editing (size errors are filtered at import time), so we re-validate here - the single
        // entry point for starting a game - to guarantee no game begins with an illegal deck.
        const usersWithInvalidDeckSize = this.getUsersWithInvalidDeckSize();
        if (usersWithInvalidDeckSize.length > 0) {
            this.handleInvalidDeckSizeAtStart(usersWithInvalidDeckSize);
            return;
        }

        try {
            this.bo3LobbyReadyTimer?.stop();
            this.rematchRequest = null;
            this.statsUpdateStatus.clear();

            const game = new Game(this.buildGameSettings(), { router: this });
            this.replaceGame(game);

            // a player's ready status is for the game it starts, so none is kept past that
            this.users.forEach((user) => {
                user.ready = false;
            });

            // a deck changed before this game is one this game is played with, which only a later change differs from
            if (this.winHistory.gamesToWinMode === GamesToWinMode.BestOfOne) {
                this.winHistory.deckChangedSinceLastGame = false;
            }

            logger.info(`Lobby: starting game id: ${game.id}`, { lobbyId: this.id });

            this.recordSetPlayersAtFirstGame();

            // Give each user the standard disconnect handler (longer timeout than during matchmaking)
            this.users.forEach((user) => {
                this.server.registerDisconnect(user.socket, user.id);
            });

            // Ask each player's client for their screen resolution so we can log it for analytics.
            // Fire-and-forget; clients reply via the `reportScreenResolution` lobby command.
            this.requestScreenResolutionsForGameStart();

            // For each user, if they have a deck, select it in the game
            this.users.forEach((user) => {
                Contract.assertNotNullLike(user.deck, `User ${user.id} doesn't have a deck assigned at game start for lobby ${this.id}`);
                game.selectDeck(user.id, user.deck);
                game.attachLobbyUser(user.id, user.socket.user);
            });
            await game.initialiseAsync();
            this.sendLobbyState(true);
            this.sendGameState(game);
        } catch (error) {
            if (this.matchmakingType === MatchmakingType.Quick) {
                logger.error(
                    'Lobby: error attempting to start matchmaking lobby, cancelling and requeueing users',
                    { error: { message: error.message, stack: error.stack }, lobbyId: this.id }
                );
                this.matchmakingFailed(error);

                this.discordDispatcher?.formatAndSendGameStartErrorAsync(
                    'Game failed to start, lobby closed',
                    error,
                    this.id,
                    this.gameFormat,
                    this.matchmakingType
                ).catch((e) => {
                    logger.error('Lobby: error sending game start error to discord', { error: { message: e.message, stack: e.stack }, lobbyId: this.id });
                });
            }
        }
    }

    /**
     * Deck-validation failures that indicate an illegal deck to actually play with (as opposed
     * to in-progress editing state). These are the failures that in-lobby flows filter out at
     * import time (deck size) or that could only be introduced by a later change such as the
     * lobby's format (Twin Suns leader-pair invariants), so they must be re-checked before a
     * game can start.
     */
    private static readonly startBlockingFailures: readonly DeckValidationFailureReason[] = [
        DeckValidationFailureReason.MinMainboardSizeNotMet,
        DeckValidationFailureReason.MinDecklistSizeNotMet,
        DeckValidationFailureReason.MaxSideboardSizeExceeded,
        DeckValidationFailureReason.MissingSecondLeader,
        DeckValidationFailureReason.MixedAlignmentLeaders,
        DeckValidationFailureReason.DuplicateLeaders,
    ];

    /**
     * Returns the lobby users whose active deck cannot legally start a game because of its size
     * (missing deck, undersized mainboard/decklist, or oversized sideboard) or a Twin Suns
     * leader-pair invariant (missing/duplicate/mismatched second leader). Also refreshes each
     * user's `deckValidationErrors` so the current state is surfaced to clients.
     */
    private getUsersWithInvalidDeckSize(): LobbyUserWrapper[] {
        const invalidUsers: LobbyUserWrapper[] = [];

        for (const user of this.users) {
            if (!user.deck) {
                invalidUsers.push(user);
                continue;
            }

            user.deckValidationErrors = this.validateLobbyDeck(user.deck);
            if (Lobby.blocksGameStart(user.deckValidationErrors)) {
                invalidUsers.push(user);
            }
        }

        return invalidUsers;
    }

    /** Validates `deck` as it is now, in the lobby's format and card pool. */
    private validateLobbyDeck(deck: Deck): IDeckValidationFailures {
        return this.deckValidator.validateInternalDeck(deck.getDecklist(), { format: this.gameFormat, cardPool: this.cardPool });
    }

    /** Whether `errors` include one that keeps a deck from starting a game ({@link startBlockingFailures}). */
    private static blocksGameStart(errors: IDeckValidationFailures): boolean {
        return Lobby.startBlockingFailures.some((reason) => reason in errors);
    }

    /**
     * Handles the case where one or more players cannot legally start due to deck size. Quick
     * lobbies have no in-lobby editing step, so they are torn down and both players are requeued
     * (requeue re-validates decks without filtering size errors, rejecting any tampered deck).
     * Editable lobbies are kept open with ready state cleared and the errors surfaced so the
     * affected player(s) can fix their deck and ready up again.
     */
    private handleInvalidDeckSizeAtStart(usersWithInvalidDeckSize: LobbyUserWrapper[]): void {
        const names = usersWithInvalidDeckSize.map((u) => u.username).join(', ');
        logger.warn(
            `Lobby: refusing to start game, invalid deck size for user(s): ${names}`,
            { lobbyId: this.id, userIds: usersWithInvalidDeckSize.map((u) => u.id) }
        );

        this.bo3LobbyReadyTimer?.stop();

        if (this.matchmakingType === MatchmakingType.Quick) {
            this.matchmakingFailed(new Error('Cannot start game: one or more players have an invalid deck'));
            return;
        }

        this.users.forEach((user) => {
            user.ready = false;
        });
        this.gameChat.addAlert(
            AlertType.Danger,
            `Cannot start game: {0} ${usersWithInvalidDeckSize.length > 1 ? 'have' : 'has'} an invalid deck (check deck size). Please fix your deck and ready up again.`,
            usersWithInvalidDeckSize.map((user) => this.lobbyChatPlayer(user))
        );
        this.sendLobbyState();
    }

    private matchmakingFailed(error?: Error) {
        this.server.removeLobby(this);

        for (const user of this.users) {
            // this will end up resolving to a call to GameServer.requeueUser, putting them back in the queue
            user.socket.send('matchmakingFailed', error.message);
        }
    }

    /**
     * Who chooses who starts the next game with the initiative, and why, or undefined for the winner of a coin flip.
     * In a set, the loser of the previous game chooses, or after a draw the player who chose for it, and a coin flip
     * decides the first game. In best of one, the loser of the previous game chooses, and a coin flip decides the lobby's
     * first game, a rematch after a draw, and one after a player has changed their deck.
     */
    private determineInitiativeChooser(): IInitiativeChooser | undefined {
        switch (this.winHistory.gamesToWinMode) {
            case GamesToWinMode.BestOfThree: {
                const winnerIds = this.winHistory.winnerIdsInOrder;
                if (this.winHistory.currentGameNumber <= 1 || winnerIds.length === 0) {
                    return undefined;
                }

                const previousWinnerId = winnerIds[winnerIds.length - 1];
                if (previousWinnerId !== 'draw') {
                    return this.loserChoosesInitiative(previousWinnerId);
                }

                return this.latestGameInitiativeChooserId
                    ? { playerId: this.latestGameInitiativeChooserId, reason: InitiativeChoiceReason.ChoseForDrawnGame }
                    : undefined;
            }
            case GamesToWinMode.BestOfOne: {
                const previousWinnerId = this.winHistory.lastWinnerId;
                if (!previousWinnerId || previousWinnerId === 'draw' || this.winHistory.deckChangedSinceLastGame) {
                    return undefined;
                }

                return this.loserChoosesInitiative(previousWinnerId);
            }
            default:
                Contract.fail(`Unknown games to win mode: ${(this.winHistory as IGameWinHistory).gamesToWinMode}`);
        }
    }

    /** The initiative choice for the player who lost the game `winnerId` won, or undefined if they are not in the lobby. */
    private loserChoosesInitiative(winnerId: string): IInitiativeChooser | undefined {
        const loser = this.users.find((user) => user.id !== winnerId);
        return loser ? { playerId: loser.id, reason: InitiativeChoiceReason.LostPreviousGame } : undefined;
    }

    private buildGameSettings(): GameConfiguration {
        const players: IUser[] = this.users.map((user) => {
            const preferences = user.socket.user.getPreferences();
            const cosmeticsSelection = preferences?.cosmetics;
            const resolvedCosmetics = this.server.cosmeticsService
                ? this.server.cosmeticsService.resolveActiveCosmetics(cosmeticsSelection)
                : CosmeticsService.resolveDefaultCosmetics(cosmeticsSelection);

            return getUserWithDefaultsSet({
                id: user.id,
                username: user.username,
                settings: {
                    optionSettings: {
                        // Persisted prefs nest prompt-reduction settings under gameOptions.autoResolve;
                        // the engine keeps optionSettings flat. Anonymous users have no persisted
                        // preferences; default to off to preserve prior behavior.
                        autoSingleTarget: preferences?.gameOptions?.autoResolve?.singleTarget ?? false,
                    },
                    cardLanguage: user.socket.user.getCardLanguage(),
                },
                cosmetics: resolvedCosmetics,
            });
        });

        return {
            id: uuidv4(),
            owner: 'Order66',
            format: this.gameFormat,
            players,
            undoMode: this.undoMode,
            cardDataGetter: this.cardDataGetter,
            legalCardTitles: this.deckValidator.getLegalCardTitles(this.gameFormat, this.cardPool),
            useActionTimer: this.useActionTimers,
            initiativeChooser: this.determineInitiativeChooser(),
            pushUpdate: () => this.sendGameState(this.game),
            scheduler: this.scheduler,
            onBo3SetForfeit: this.buildBo3SetForfeitHandler(),
        };
    }

    private async onSpectatorLobbyMessage(socket: Socket, command: string, ...args): Promise<void> {
        try {
            if (!this.withinCommandLimit(socket, command)) {
                return;
            }

            const method = spectatorCommands.get(command);
            if (!method || typeof this[method] !== 'function') {
                this.rejectCommand(socket, command, CommandRejectionReason.UnknownCommand, 'not a spectator command');
                return;
            }

            await this[method](socket, ...args);
        } catch (error) {
            if (error instanceof CommandRejectedError) {
                this.rejectCommand(socket, command, error.reason, error.message);
                return;
            }

            logger.error('Lobby: error processing spectator lobby message', { error: { message: error.message, stack: error.stack }, lobbyId: this.id });
        }
    }

    /**
     * Tells the sender that their command was refused, with the {@link commandRejectedEvent}, and logs it as a warning: a
     * client sending something the server cannot use is not an error of the server's. `detail` is for the log only.
     */
    private rejectCommand(socket: Socket, command: unknown, reason: CommandRejectionReason, detail: string): void {
        // a client may send anything as the command, including an object that cannot be turned into a string
        const rejection: ICommandRejection = { command: typeof command === 'string' ? command.substring(0, 64) : `<${typeof command}>`, reason };

        logger.warn(`Lobby: refused command '${rejection.command}' (${reason}): ${detail}`, { lobbyId: this.id, userId: socket.user.getId() });
        socket.send(commandRejectedEvent, rejection);
    }

    /**
     * Counts a command, whatever it is, against the sender's {@link CommandLimit}, and says whether it may go on. Past the
     * limit it is refused, and the sender is told (and it is logged) only for the first of a run of refused commands, so
     * that sending more makes the server do no more.
     */
    private withinCommandLimit(socket: Socket, command: unknown): boolean {
        const userId = socket.user.getId();
        if (this.commandsSent.msUntilAllowed(userId, Lobby.CommandLimit.perWindow) > 0) {
            if (!this.usersOverCommandLimit.has(userId)) {
                this.usersOverCommandLimit.add(userId);
                this.rejectCommand(
                    socket,
                    command,
                    CommandRejectionReason.RateLimited,
                    `more than ${Lobby.CommandLimit.perWindow} commands within ${Lobby.CommandLimit.windowMs / 1000}s; refusing the rest without notice until one is accepted`
                );
            }
            return false;
        }

        this.usersOverCommandLimit.delete(userId);
        this.commandsSent.record(userId);
        return true;
    }

    private async onLobbyMessage(socket: Socket, command: string, ...args): Promise<void> {
        const start = process.hrtime.bigint();
        try {
            if (!this.withinCommandLimit(socket, command)) {
                return;
            }

            if (!EnumHelpers.isEnumValue(command, LobbyCommand) || typeof this[command] !== 'function') {
                this.rejectCommand(socket, command, CommandRejectionReason.UnknownCommand, 'not a lobby command');
                return;
            }

            this.updateUserLastActivity(socket.user.getId());
            await this[command](socket, ...args);
            this.sendLobbyState();
            const end = process.hrtime.bigint();
            const durationMs = Number(end - start) / 1e6;

            if (durationMs > 100) {
                logger.info('[Lobby] LobbyCommand took longer than 100ms to process', {
                    command,
                    userId: socket.user.getId(),
                    lobbyId: this.id,
                    durationMs: Number(durationMs.toFixed(2)),
                    timestamp: new Date().toISOString(),
                    promptType: this.game?.getPlayerById(socket.user.getId())?.promptState.promptType ?? 'null',
                });
            }
        } catch (error) {
            if (error instanceof CommandRejectedError) {
                this.rejectCommand(socket, command, error.reason, error.message);
                return;
            }

            logger.error('Lobby: error processing lobby message', { error: { message: error.message, stack: error.stack }, lobbyId: this.id });
        }
    }

    private async onGameMessage(socket: Socket, command: string, ...args): Promise<void> {
        const start = process.hrtime.bigint();

        try {
            if (!this.withinCommandLimit(socket, command)) {
                return;
            }

            this.gameMessageErrorCount = 0;

            if (!EnumHelpers.isEnumValue(command, GameCommand)) {
                this.rejectCommand(socket, command, CommandRejectionReason.UnknownCommand, 'not a game command');
                return;
            }

            if (!this.game) {
                this.rejectCommand(socket, command, CommandRejectionReason.NoGame, 'the lobby has no game');
                return;
            }

            this.updateUserLastActivity(socket.user.getId());

            // if (command === 'leavegame') {
            //     return this.onLeaveGame(socket);
            // }

            if (typeof this.game[command] !== 'function') {
                this.rejectCommand(socket, command, CommandRejectionReason.UnknownCommand, 'not a method of the game');
                return;
            }

            if (command === GameCommand.Chat) {
                if (!isChatMessage(args[0])) {
                    this.rejectCommand(socket, command, CommandRejectionReason.InvalidArguments, `the message is not a string of at most ${maxChatMessageLength} characters`);
                    return;
                }
                if (!this.checkUserCanChat(socket.user.getId(), 'game chat message')) {
                    return;
                }
            }

            rejectUnusableGameCommandArguments(command, args, socket.user.getId());

            const result = await this.game[command](socket.user.getId(), ...args);

            // an undo the game refuses has changed nothing, and the sender is told so; a failed one is the server's error,
            // already reported, and the players are sent what the game restored. Other commands' results are not reported.
            if (command === GameCommand.RollbackToSnapshot && result === UndoOutcome.Refused) {
                this.rejectCommand(socket, command, CommandRejectionReason.NotAllowed, 'the game refused the undo');
                return;
            }

            this.game.continue();

            this.sendGameState(this.game);

            const end = process.hrtime.bigint();
            const durationMs = Number(end - start) / 1e6;

            if (durationMs > 100) {
                logger.info('[Lobby] GameCommand took longer than 100ms to process', {
                    command,
                    userId: socket.user.getId(),
                    lobbyId: this.id,
                    durationMs: Number(durationMs.toFixed(2)),
                    timestamp: new Date().toISOString(),
                    promptType: this.game.getPlayerById(socket.user.getId())?.promptState.promptType ?? 'null',
                });
            }
        } catch (error) {
            if (error instanceof CommandRejectedError) {
                this.rejectCommand(socket, command, error.reason, error.message);
                return;
            }

            logger.error('Game: error processing game message', { error: { message: error.message, stack: error.stack }, lobbyId: this.id });
            this.game?.recordError(error);
        }
    }

    public handleMatchmakingDisconnect() {
        if (this.matchmakingType !== MatchmakingType.Quick) {
            logger.error('Lobby: attempting to use quick lobby disconnect on non-quick lobby', { lobbyId: this.id });
            return;
        }

        if (this.game) {
            return;
        }

        if (this.matchingCountdownTask) {
            this.matchingCountdownTask.cancel();
        }

        this.matchingCountdownText = 'Opponent has disconnected, re-entering queue';
        this.sendLobbyState();

        this.buildSafeTimeout(() => {
            for (const user of this.users) {
                logger.error(`Lobby: requeueing user ${user.id} after matched user disconnected`);
                if (!user.deck || !user.deck.originalDeckList) {
                    logger.error(`Lobby: Cannot requeue user ${user.id} - no deck found`, { lobbyId: this.id, userId: user.id });
                    user.socket.send('connection_error', 'Unable to requeue: deck not found');
                    continue;
                }
                this.server.requeueUser(
                    user.socket,
                    this.queueFormatKey,
                    user.socket.user,
                    user.deck.originalDeckList,
                    user.matchmakingSearchContext?.preference,
                    user.matchmakingSearchContext?.searchStartedAt,
                    user.matchmakingSearchContext?.preferencesPublishedAt
                );
                user.socket.send('matchmakingFailed', 'Player disconnected');
            }

            this.server.removeLobby(this);
        },
        2000, 'Lobby: error requeueing user after disconnect');
    }

    /**
     * Schedules lobby-owned work, tagging it so that anything the callback throws is attributed to
     * this lobby in the logs. The guard itself lives in the scheduler, so scheduling is safe whether
     * or not a caller comes through here.
     */
    private buildSafeTimeout(callback: () => void, delayMs: number, errorMessage: string): IScheduledTask {
        return this.scheduler.setTimeout(callback, delayMs, {
            message: errorMessage,
            metadata: { lobbyId: this.id },
        });
    }

    public handleError(game: Game, error: Error, severity = GameErrorSeverity.Normal) {
        logger.error('Lobby: handleError', { error: { message: error.message, stack: error.stack }, lobbyId: this.id });

        let maxErrorCountExceeded = false;

        this.gameMessageErrorCount++;
        if (this.gameMessageErrorCount > Lobby.MaxGameMessageErrors) {
            logger.error('Lobby: too many errors for request, halting', { lobbyId: this.id });
            severity = GameErrorSeverity.SevereHaltGame;
            maxErrorCountExceeded = true;
        }

        if (game && (severity === GameErrorSeverity.SevereGameMessageOnly || severity === GameErrorSeverity.SevereHaltGame)) {
            const discordMessage = maxErrorCountExceeded
                ? `Maximum error count ${Lobby.MaxGameMessageErrors} exceeded, game halted to prevent server crash`
                : 'Severe game error reported, game is in an unrecoverable state';

            const [player1Id, player2Id] = game.getPlayers().map((p) => p.id);

            const gameState = this.game.captureGameState(player1Id);
            this.discordDispatcher.formatAndSendServerErrorAsync(
                discordMessage,
                error,
                gameState,
                this.game.getLogMessages(),
                this.id,
                player1Id,
                player2Id,
                this.gameFormat,
                this.matchmakingType,
                this.game.gameStepsSinceLastUndo,
                game.getErrorHistory()
            )
                .catch((e) => logger.error('Server error could not be sent to Discord: Unhandled error', { error: { message: e.message, stack: e.stack }, lobbyId: this.id }));

            game.addMessage(
                `A server error has occurred, apologies. Your game may now be in an inconsistent state, or you may be able to continue. The error has been reported to the dev team. If this happens again, please take a screenshot and reach out in the Karabast discord (game id ${this.id})`,
            );

            // send game state so that the message can be seen
            this.sendGameState(this.game);

            if (severity === GameErrorSeverity.SevereHaltGame) {
                // this is ugly since we're probably within an exception handler currently, but if we get here it's already crisis
                throw error;
            }
        }
    }

    public handleSerializationFailure(game: Game, error: Error): never {
        logger.error('Lobby: handleSerializationFailure', { error: { message: error.message, stack: error.stack }, lobbyId: this.id });

        const [player1Id, player2Id] = game.getPlayers().map((p) => p.id);

        const gameState = this.game.captureGameState(player1Id);

        this.discordDispatcher.formatAndSendServerErrorAsync(
            'Error during game state serialization, game is an unrecoverable state',
            error,
            gameState,
            this.game.getLogMessages(),
            this.id,
            player1Id,
            player2Id,
            this.gameFormat,
            this.matchmakingType,
            this.game.gameStepsSinceLastUndo,
            game.getErrorHistory()
        )
            .catch((e) => logger.error('Server error could not be sent to Discord: Unhandled error', { error: { message: e.message, stack: e.stack }, lobbyId: this.id }));

        // send a failure game state to the players
        this.sendGameState(this.game);

        throw error;
    }

    /**
     * Public method to send a statsSubmitNotification message to a player.
     */
    public sendStatsMessageToUser(userId: string, messageParameters: IStatsMessageFormat | null) {
        // if the user doesn't exist in the lobby skip
        if (this.hasPlayer(userId) && messageParameters && messageParameters.type !== StatsSaveStatus.DoNotSend) {
            // we try/catch in the offchance the user disconnects after the if statement
            try {
                // cache update message in case we undo the game-end and end again
                if (this.statsUpdateStatus.has(userId)) {
                    this.statsUpdateStatus.get(userId).set(messageParameters.source, messageParameters);
                } else {
                    this.statsUpdateStatus.set(userId, new Map([[messageParameters.source, messageParameters]]));
                }
                this.getUser(userId).socket.send('statsSubmitNotification', messageParameters);
            } catch (error) {
                logger.error('(sendStatsMessageToUser): Error sending statsSubmitNotification', { error: { message: error.message, stack: error.stack }, lobbyId: this.id, userId });
                return;
            }
        }
    }

    /**
     * Private method to update a players stats on Karabast
     */
    private async updateKarabastPlayerStatsAsync(updatingPlayer: Player, opponentPlayer: Player, score: ScoreType): Promise<StatsMessageKey> {
        try {
            Contract.assertNotNullLike(updatingPlayer.lobbyDeck, `Updating player ${updatingPlayer.id} has no deck assigned at stats update time`);
            Contract.assertNotNullLike(opponentPlayer.lobbyDeck, `Opponent player ${opponentPlayer.id} has no deck assigned at stats update time`);

            if (!updatingPlayer.lobbyUser.isAuthenticatedUser()) {
                return StatsMessageKey.LoggedInOnly;
            }
            if (!updatingPlayer.lobbyDeck.isPresentInDb) {
                return StatsMessageKey.SavedDecksOnly;
            }

            // Get the deck service
            const opponentPlayerLeaderId = await this.cardDataGetter.getCardBySetCodeAsync(opponentPlayer.lobbyDeck.leader.id);
            const opponentPlayerBaseId = await this.cardDataGetter.getCardBySetCodeAsync(opponentPlayer.lobbyDeck.base.id);
            await this.server.deckService.updateDeckStatsAsync(
                updatingPlayer.lobbyUser.getId(),
                updatingPlayer.lobbyDeck.id,
                score,
                opponentPlayerLeaderId.internalName,
                opponentPlayerBaseId.internalName,
            );
            logger.info(`Lobby ${this.id}: Successfully updated deck stats in Karabast for game ${this.id}`, { lobbyId: this.id, userId: updatingPlayer.lobbyUser.getId() });
            return StatsMessageKey.Success;
        } catch (error) {
            logger.error(`Lobby ${this.id}: Error updating deck Karabast stats for a player:`, { error: { message: error.message, stack: error.stack }, lobbyId: this.id, userId: updatingPlayer.lobbyUser.getId() });
            return StatsMessageKey.DefaultErrorUpdatingStats;
        }
    }


    /**
     * Private method to update a players SWU stats
     * @param game
     * @param player1
     * @param player2
     * @param sequenceNumber - For Bo3 games, indicates which game in the set (1, 2, or 3). Omitted for Bo1.
     */
    private async updatePlayerSWUStatsAsync(game: Game, player1: Player, player2: Player, sequenceNumber?: number): Promise<{ player1StatsMessageKey: StatsMessageKey | null; player2StatsMessageKey: StatsMessageKey | null }> {
        try {
            const swuStatsMessageKey = await this.server.swuStatsHandler.sendSWUStatsGameResultAsync(
                game,
                player1,
                player2,
                this.id,
                this.server,
                sequenceNumber,
            );
            // Success return message
            logger.info(`Lobby ${this.id}: Successfully updated deck SWUStats stats for game ${game.id}`, { lobbyId: this.id });
            return {
                player1StatsMessageKey: player1.lobbyDeck.deckSource === DeckSource.SWUStats ? swuStatsMessageKey : null,
                player2StatsMessageKey: player2.lobbyDeck.deckSource === DeckSource.SWUStats ? swuStatsMessageKey : null
            };
        } catch (error) {
            // return error stat message for SWUStats
            logger.error(`Lobby ${this.id}: An error occurred while sending stats to SWUStats in ${game.id}`, { error: { message: error.message, stack: error.stack }, lobbyId: this.id });
            return {
                player1StatsMessageKey: player1.lobbyDeck.deckSource === DeckSource.SWUStats ? StatsMessageKey.DefaultErrorSendingStats : null,
                player2StatsMessageKey: player2.lobbyDeck.deckSource === DeckSource.SWUStats ? StatsMessageKey.DefaultErrorSendingStats : null
            };
        }
    }


    /**
     * Private method to update a players SWU stats
     * @param game
     * @param player1
     * @param player2
     * @param sequenceNumber - For Bo3 games, indicates which game in the set (1, 2, or 3). Omitted for Bo1.
     */
    private async updatePlayerSWUBaseAsync(game: Game, player1: Player, player2: Player, sequenceNumber?: number): Promise<{ player1StatsMessageKey: StatsMessageKey | null; player2StatsMessageKey: StatsMessageKey | null }> {
        try {
            const [p1statsMessageKey, p2statsMessageKey] = await this.server.swuBaseHandler.sendGameResultAsync(game, player1, player2, this.id, this.server, sequenceNumber ?? 1, this.format);
            // Success return message
            logger.info(`Lobby ${this.id}: Successfully updated deck SWUBase stats for game ${game.id}`, { lobbyId: this.id });
            return {
                player1StatsMessageKey: player1.lobbyDeck.deckSource === DeckSource.SWUBase ? p1statsMessageKey : null,
                player2StatsMessageKey: player2.lobbyDeck.deckSource === DeckSource.SWUBase ? p2statsMessageKey : null
            };
        } catch (error) {
            // return error stat message for SWUStats
            logger.error(`Lobby ${this.id}: An error occurred while sending stats to SWUBase in ${game.id}`, { error: { message: error.message, stack: error.stack }, lobbyId: this.id });
            return {
                player1StatsMessageKey: player1.lobbyDeck.deckSource === DeckSource.SWUBase ? StatsMessageKey.DefaultErrorSendingStats : null,
                player2StatsMessageKey: player2.lobbyDeck.deckSource === DeckSource.SWUBase ? StatsMessageKey.DefaultErrorSendingStats : null
            };
        }
    }

    /**
     * Updates deck statistics when a game ends
     * @param game The game that has ended
     * @param sequenceNumber - For Bo3 games, indicates which game in the set (1, 2, or 3). Omitted for Bo1.
     */
    private async endGameUpdateStatsAsync(game: Game, sequenceNumber?: number): Promise<void> {
        logger.info(`Lobby ${this.id}: Updating deck stats for game ${game.id}`, { lobbyId: this.id });
        // pre-populate the status messages with an error that we will send by default in case something fails
        const player1KarabastStatus = createStatsMessage(StatsSource.Karabast);
        const player2KarabastStatus = createStatsMessage(StatsSource.Karabast);

        // Get the players from the game
        const players = game.getPlayers();
        if (players.length !== 2) {
            for (const player of players) {
                this.sendStatsMessageToUser(player.id, player1KarabastStatus);
            }
            throw Error(`Lobby ${this.id}: Cannot update stats for game with ${players.length} players`);
        }
        const [player1, player2] = players;

        // Validate that lobby users are attached to players
        Contract.assertNotNullLike(player1.lobbyUser, `Lobby ${this.id}: player1 ${player1.id} has no lobbyUser attached at stats send time`);
        Contract.assertNotNullLike(player2.lobbyUser, `Lobby ${this.id}: player2 ${player2.id} has no lobbyUser attached at stats send time`);
        Contract.assertNotNullLike(player1.lobbyDeck, `Lobby ${this.id}: player1 ${player1.id} has no deck assigned at stats send time`);
        Contract.assertNotNullLike(player2.lobbyDeck, `Lobby ${this.id}: player2 ${player2.id} has no deck assigned at stats send time`);

        // SWUStats
        const player1SwuStatsStatus = player1.lobbyDeck?.deckSource === DeckSource.SWUStats
            ? createStatsMessage(StatsSource.SwuStats)
            : null;
        const player2SwuStatsStatus = player2.lobbyDeck?.deckSource === DeckSource.SWUStats
            ? createStatsMessage(StatsSource.SwuStats)
            : null;

        // SWUBase
        const player1SwuBaseStatus = player1.lobbyDeck?.deckSource === DeckSource.SWUBase
            ? createStatsMessage(StatsSource.SwuBase)
            : null;
        const player2SwuBaseStatus = player2.lobbyDeck?.deckSource === DeckSource.SWUBase
            ? createStatsMessage(StatsSource.SwuBase)
            : null;

        try {
            // Determine the winner and loser
            let winner, loser;
            if (game.winnerNames.includes(player1.name)) {
                winner = player1;
                loser = player2;
            } else if (game.winnerNames.includes(player2.name)) {
                winner = player2;
                loser = player1;
            }

            // If we have a draw (or couldn't determine winner/loser), set as draw
            const isDraw = !winner || !loser || game.winnerNames.length > 1;

            // set winner/loser state
            const player1Score = isDraw ? ScoreType.Draw : winner === player1 ? ScoreType.Win : ScoreType.Lose;
            const player2Score = isDraw ? ScoreType.Draw : winner === player1 ? ScoreType.Lose : ScoreType.Win;

            // Only update stats if the game has a winner and made it into the second round at least
            if (!game.isEnded || !game.finishedAt) {
                throw new Error(`Lobby ${this.id}: Cannot update stats for game with: ${!game.isEnded
                    ? `winnerNames length being ${game.winnerNames.length}` : ''}
                    ${!game.finishedAt ? 'game finishedAt missing' : ''} `);
            }

            if (this.game.roundNumber <= 1) {
                updateStatsMessage(player1KarabastStatus, StatsMessageKey.NotUpdatedBeforeRound2);
                updateStatsMessage(player2KarabastStatus, StatsMessageKey.NotUpdatedBeforeRound2);
                updateStatsMessage(player1SwuStatsStatus, StatsMessageKey.NotUpdatedBeforeRound2);
                updateStatsMessage(player2SwuStatsStatus, StatsMessageKey.NotUpdatedBeforeRound2);
                updateStatsMessage(player1SwuBaseStatus, StatsMessageKey.NotUpdatedBeforeRound2);
                updateStatsMessage(player2SwuBaseStatus, StatsMessageKey.NotUpdatedBeforeRound2);
                logger.info('stats not updated due to game ending before round 2', { lobbyId: this.id });
                return;
            }

            // Update Karabast stats
            const player1KarabastMessageKey = await this.updateKarabastPlayerStatsAsync(player1, player2, player1Score);
            const player2KarabastMessageKey = await this.updateKarabastPlayerStatsAsync(player2, player1, player2Score);

            updateStatsMessage(player1KarabastStatus, player1KarabastMessageKey);
            updateStatsMessage(player2KarabastStatus, player2KarabastMessageKey);

            // Send to SWUstats if handler is available
            if (this.swuStatsEnabled && (player1SwuStatsStatus || player2SwuStatsStatus)) {
                if (this.format === SwuGameFormat.Premier) {
                    const {
                        player1StatsMessageKey,
                        player2StatsMessageKey
                    } = await this.updatePlayerSWUStatsAsync(game, player1, player2, sequenceNumber);
                    updateStatsMessage(player1SwuStatsStatus, player1StatsMessageKey);
                    updateStatsMessage(player2SwuStatsStatus, player2StatsMessageKey);
                } else { // Send warning that swustats are not updated when in non-premier format.
                    updateStatsMessage(player1SwuStatsStatus, StatsMessageKey.NonPremierNotSupported);
                    updateStatsMessage(player2SwuStatsStatus, StatsMessageKey.NonPremierNotSupported);
                }
            }

            // Send to SWUBase if handler is available
            if (this.swuBaseEnabled && (player1SwuBaseStatus || player2SwuBaseStatus)) {
                if (this.format === SwuGameFormat.Premier) {
                    const {
                        player1StatsMessageKey,
                        player2StatsMessageKey
                    } = await this.updatePlayerSWUBaseAsync(game, player1, player2, sequenceNumber ?? 1);

                    updateStatsMessage(player1SwuBaseStatus, player1StatsMessageKey);
                    updateStatsMessage(player2SwuBaseStatus, player2StatsMessageKey);
                } else {
                    updateStatsMessage(player1SwuBaseStatus, StatsMessageKey.NonPremierNotSupported);
                    updateStatsMessage(player2SwuBaseStatus, StatsMessageKey.NonPremierNotSupported);
                }
            }
            logger.info(`Lobby ${this.id}: Successfully updated deck stats for ${game.id}`, { lobbyId: this.id });
        } finally {
            this.sendStatsMessageToUser(player1.id, player1KarabastStatus);
            this.sendStatsMessageToUser(player2.id, player2KarabastStatus);
            if (this.swuStatsEnabled) {
                this.sendStatsMessageToUser(player1.id, player1SwuStatsStatus);
                this.sendStatsMessageToUser(player2.id, player2SwuStatsStatus);
            }
            if (this.swuBaseEnabled) {
                this.sendStatsMessageToUser(player1.id, player1SwuBaseStatus);
                this.sendStatsMessageToUser(player2.id, player2SwuBaseStatus);
            }
        }
    }

    /**
     * Updates stats for the current game, handling both fresh updates and repeated end-game scenarios.
     * @param sequenceNumber - For Bo3 games, indicates which game in the set (1, 2, or 3). Omitted for Bo1.
     */
    private updateEndGameStatsIfNeeded(sequenceNumber?: number): void {
        if (this.game.statsUpdated) {
            this.sendRepeatedEndGameUpdateStatsMessages();
        } else {
            this.game.statsUpdated = true;
            this.endGameUpdateStatsAsync(this.game, sequenceNumber).catch((error) => {
                logger.error(`Lobby ${this.id}: Failed to update deck stats:`, { error: { message: error.message, stack: error.stack }, lobbyId: this.id });
            });
        }
    }

    /**
     * If the game has already ended and stats were updated (i.e. there was an undo and we're ending again),
     * send a clear stats message to the user
     */
    private sendRepeatedEndGameUpdateStatsMessages(): void {
        const cachedMessages: { userId: string; content: IStatsMessageFormat }[] = [];

        for (const [userId, messageTypes] of this.statsUpdateStatus) {
            for (const messageType of messageTypes.values()) {
                cachedMessages.push({ userId, content: messageType });
            }
        }

        for (const message of cachedMessages) {
            // if the last message was not a success, just repeat the same message
            if (message.content.type !== StatsSaveStatus.Success) {
                this.sendStatsMessageToUser(message.userId, message.content);
                continue;
            }

            this.sendStatsMessageToUser(message.userId,
                {
                    type: StatsSaveStatus.Warning,
                    source: message.content.source,
                    message: 'stats already updated for this game'
                }
            );
        }
    }

    private sendGameStateToSpectator(socket: Socket, spectatorId: string): void {
        if (this.game) {
            this.sendSpectatorGameState(socket, this.game, spectatorId, this.getSpectatorSummary());
        }
    }

    /**
     * Sends a spectator the game, which also counts the current hour as one the spectator spent watching
     * ({@link GameServer.recordSpectatingHour}). Every game state a spectator is sent goes through here.
     */
    private sendSpectatorGameState(socket: Socket, game: Game, spectatorId: string, spectatorSummary: ISpectatorSummary): void {
        socket.send('gamestate', this.buildSpectatorGameState(game, spectatorId, spectatorSummary));
        this.server.recordSpectatingHour(spectatorId);
    }

    /** What the lobby sends as `gamestate` to one player: the engine's state for them, plus who is watching. */
    private buildGameState(game: Game, participantId: string, spectatorSummary: ISpectatorSummary) {
        return { ...game.getState(participantId), spectatorSummary };
    }

    /** What the lobby sends as `gamestate` to one spectator: as for a player, but seen through {@link SpectatorView}. */
    private buildSpectatorGameState(game: Game, spectatorId: string, spectatorSummary: ISpectatorSummary): ISpectatorGameState & { spectatorSummary: ISpectatorSummary } {
        return { ...this.getSpectatorView().gameState(game.getState(spectatorId)), spectatorSummary };
    }

    /** What the lobby sends as `lobbystate` to a spectator: only what its client reads, seen through {@link SpectatorView}. */
    private buildSpectatorLobbyState(): ISpectatorLobbyState {
        return this.getSpectatorView().lobbyState(this.getLobbyState());
    }

    /** There is a spectator only once a game has started, and so a view of its players. */
    private getSpectatorView(): SpectatorView {
        Contract.assertNotNullLike(this.spectatorView, 'Lobby: a spectator is being sent a state before any game has started');
        return this.spectatorView;
    }

    public getSpectatorSummary(): ISpectatorSummary {
        return {
            count: this.spectators.filter((spectator) => spectator.state === 'connected').length,
        };
    }

    /**
     * Call after anything that may change who is watching, with the count from before. If the count changed, pushes
     * it to the lobby's participants, at most once per {@link SpectatorSummaryPushIntervalMs}.
     *
     * @returns whether a push went out now
     */
    private onSpectatorCountMaybeChanged(countBefore: number): boolean {
        if (this.getSpectatorSummary().count === countBefore) {
            return false;
        }

        return this.requestSpectatorSummaryPush();
    }

    /** Pushes the spectator summary now, or at the end of the cooldown if one is running. Returns whether it went now. */
    private requestSpectatorSummaryPush(): boolean {
        if (this.spectatorSummaryCooldownTask) {
            this.spectatorSummaryPushPending = true;
            return false;
        }

        this.pushSpectatorSummary();
        this.spectatorSummaryCooldownTask = this.buildSafeTimeout(() => {
            this.spectatorSummaryCooldownTask = undefined;
            if (this.spectatorSummaryPushPending) {
                this.spectatorSummaryPushPending = false;
                this.requestSpectatorSummaryPush();
            }
        }, Lobby.SpectatorSummaryPushIntervalMs, 'Lobby: error pushing the spectator summary');
        return true;
    }

    /**
     * During a game, the game state goes to the players and spectators. Between games, the lobby state goes to the
     * players only: spectators are sent the lobby state once, when they arrive.
     */
    private pushSpectatorSummary(): void {
        if (this.game) {
            this.sendGameState(this.game);
        } else {
            this.sendLobbyState();
        }
    }

    private sendLobbyStateToSpectator(socket: Socket): void {
        socket.send('lobbystate', this.buildSpectatorLobbyState());
    }

    public handleGameEnd(game: Game): void {
        // only the lobby's current game decides its results
        if (game !== this.game) {
            return;
        }

        // Record winner based on game mode
        this.recordGameResult(this.gamesToWinMode);

        // Handle stats and other end-game logic based on game mode
        switch (this.gamesToWinMode) {
            case GamesToWinMode.BestOfOne:
                this.updateEndGameStatsIfNeeded();
                break;
            case GamesToWinMode.BestOfThree: {
                const bo3History = this.winHistory as IBestOfThreeHistory;
                this.updateEndGameStatsIfNeeded(bo3History.currentGameNumber);

                // a player's second win decides the set, which records its result, timed or not
                this.recordBo3SetWonOnTwoWins();

                // Start a 30s timer to auto-transition if the set goes on
                if (this.useActionTimers && !this.isBo3SetDecided) {
                    this.startBo3TransitionTimer();
                }
                break;
            }
            default:
                Contract.fail(`Unknown games to win mode: ${this.gamesToWinMode}`);
        }

        // Send updated lobby state so clients see the new score immediately
        this.sendLobbyState();
    }

    /**
     * Reverts the win history state when a game end is undone via the rollback mechanism.
     * This is called when a player uses undo to revert past the game end.
     * Note: Stats updates are not affected - this scenario is already handled by the stats logic.
     */
    public handleUndoGameEnd(): void {
        // a rematch is asked for after a game, so one asked for after this game's end is withdrawn as the game goes on
        this.rematchRequest = null;

        switch (this.winHistory.gamesToWinMode) {
            case GamesToWinMode.BestOfOne:
                // Clear the recorded winner
                this.winHistory.lastWinnerId = undefined;
                logger.info('Lobby: Bo1 game end undone, cleared lastWinnerId', { lobbyId: this.id });
                break;
            case GamesToWinMode.BestOfThree: {
                // Remove the last recorded game result
                if (this.winHistory.winnerIdsInOrder.length > 0) {
                    const removedWinnerId = this.winHistory.winnerIdsInOrder.pop();
                    logger.info(`Lobby: Bo3 game end undone, removed winner ${removedWinnerId} from history`, { lobbyId: this.id });
                }

                // Clear set end result: the undone game may have won the set, the only result an undo can take back
                this.winHistory.setEndResult = undefined;

                // Clear the transition timer since we're back to an active game
                this.clearBo3TransitionTimer();

                // Clear confirmation tracking since we're back to an active game
                this.bo3NextGameConfirmedBy?.clear();
                break;
            }
            default:
                Contract.fail(`Unknown games to win mode: ${(this.winHistory as any).gamesToWinMode}`);
        }

        // Send updated lobby state so clients see the reverted state
        this.sendLobbyState();
    }

    /** Records the set as won once a player has won two of its games, unless it already has a result. */
    private recordBo3SetWonOnTwoWins(): void {
        if (this.hasBo3PlayerWithTwoWins()) {
            this.recordBo3SetEnd({ endedReason: Bo3SetEndedReason.WonTwoGames });
        }
    }

    /**
     * Records how the set ended, unless it already has a result: a set's result, once recorded, is final. Stops the ready
     * timer and the move to the next game, which only a set that goes on has use for.
     */
    private recordBo3SetEnd(result: IBo3SetEndResult): void {
        Contract.assertTrue(this.winHistory.gamesToWinMode === GamesToWinMode.BestOfThree);

        if (!this.winHistory.setEndResult) {
            this.winHistory.setEndResult = result;
        }

        this.bo3LobbyReadyTimer?.stop();
        this.clearBo3TransitionTimer();
    }

    /**
     * Starts the 30-second timer for auto-transitioning to the next Bo3 game.
     */
    private startBo3TransitionTimer(): void {
        this.clearBo3TransitionTimer();

        this.bo3TransitionTask = this.buildSafeTimeout(
            () => this.onBo3TransitionTimerExpired(),
            30 * 1000,
            'Lobby: error in Bo3 transition timer'
        );

        this.gameChat.addAlert(AlertType.Notification, 'The game will be ended and moved to the next lobby in 30 seconds.');
        logger.info('Lobby: started 30s Bo3 transition timer', { lobbyId: this.id });
    }

    /**
     * Clears the Bo3 transition timer if it exists.
     */
    private clearBo3TransitionTimer(): void {
        if (this.bo3TransitionTask) {
            this.bo3TransitionTask.cancel();
            this.bo3TransitionTask = undefined;
            logger.info('Lobby: cleared Bo3 transition timer', { lobbyId: this.id });
        }
    }

    /**
     * Performs the transition to the next Bo3 game. This is the shared logic
     * called when both players confirm or when the transition timer expires.
     * @param alertPrefix The message prefix for the alert (e.g., "Both players confirmed" or "Time expired")
     */
    private transitionToNextBo3Game(alertPrefix: string): void {
        this.clearBo3TransitionTimer();

        Contract.assertTrue(this.winHistory.gamesToWinMode === GamesToWinMode.BestOfThree);
        this.winHistory.currentGameNumber++;

        // Reset for next game (winner was already recorded in handleGameEnd)
        this.replaceGame(null);
        this.bo3NextGameConfirmedBy?.clear();

        // Track when lobby was loaded for timer calculation
        this.bo3LobbyLoadedAt = this.scheduler.currentDate();

        this.gameChat.addAlert(AlertType.Notification, `${alertPrefix}. Proceeding to game ${this.winHistory.currentGameNumber}.`);
        logger.info(`Lobby: ${alertPrefix.toLowerCase()}, proceeding to Bo3 game ${this.winHistory.currentGameNumber}`, { lobbyId: this.id });

        this.sendLobbyState();
    }

    /**
     * Initializes the Bo3 lobby ready timer with handlers.
     * Called once when Bo3 mode is initialized. Does nothing if action timers are disabled.
     */
    private initializeBo3LobbyReadyTimer(): void {
        if (!this.useActionTimers) {
            return;
        }

        this.bo3LobbyReadyTimer = new SimpleActionTimer(
            30,
            this.scheduler,
            { message: 'Lobby: error in Bo3 lobby ready timer', metadata: { lobbyId: this.id } }
        );

        // Handler at 20 seconds remaining (warning)
        this.bo3LobbyReadyTimer.addSpecificTimeHandler(20, (setStatus) => {
            setStatus(PlayerTimeRemainingStatus.Warning);
            this.gameChat.addAlert(AlertType.Warning, '20 seconds remaining to sideboard and ready up.');
            this.sendLobbyState();
        });

        // Handler at 10 seconds remaining (danger)
        this.bo3LobbyReadyTimer.addSpecificTimeHandler(10, (setStatus) => {
            setStatus(PlayerTimeRemainingStatus.Danger);
            this.gameChat.addAlert(AlertType.Danger, '10 seconds remaining to sideboard and ready up.');
            this.sendLobbyState();
        });

        // Handler at 0 seconds (timer expired)
        this.bo3LobbyReadyTimer.addSpecificTimeHandler(0, () => {
            this.onBo3LobbyReadyTimerExpired();
        });
    }

    /** Called when the Bo3 lobby ready timer expires: the player who has not readied runs out of time, which ends the set. */
    private onBo3LobbyReadyTimerExpired(): void {
        Contract.assertTrue(this.winHistory.gamesToWinMode === GamesToWinMode.BestOfThree);

        // the timer stops as the set ends, and a set that has ended is left as it is
        if (this.isBo3SetDecided) {
            logger.warn('Lobby: Bo3 lobby ready timer expired but the set has already ended', { lobbyId: this.id });
            return;
        }

        // the timer runs only while one of the two players is ready: it starts as the first readies, and stops as that
        // player unreadies, as the other readies (which starts the game), and as either leaves (which ends the set). Should
        // it run out otherwise, there is no one player to time out, and the set goes on rather than being left stuck.
        const notReadyUsers = this.users.filter((u) => !u.ready);
        if (this.users.length !== 2 || notReadyUsers.length !== 1) {
            logger.error(
                `Lobby: Bo3 lobby ready timer expired with ${notReadyUsers.length} of ${this.users.length} players not ready`,
                { lobbyId: this.id }
            );
            this.recoverFromBo3LobbyReadyTimer();
            return;
        }

        const timeoutPlayer = notReadyUsers[0];
        logger.info(`Lobby: Bo3 lobby ready timer expired, player ${timeoutPlayer.username} timed out`, { lobbyId: this.id, userName: timeoutPlayer.username, userId: timeoutPlayer.id });

        this.recordBo3SetEnd({
            endedReason: Bo3SetEndedReason.OnePlayerLobbyTimeout,
            timeoutPlayerId: timeoutPlayer.id
        });

        this.gameChat.addAlert(AlertType.Danger, '{0} did not ready in time. The set has ended.', this.lobbyChatPlayer(timeoutPlayer));
        this.sendLobbyState();
    }

    /**
     * Keeps a set going whose ready timer ran out with no one player to time out: starts the game if both players are
     * ready for it, and otherwise stops the timer, which the next player to ready starts again.
     */
    private recoverFromBo3LobbyReadyTimer(): void {
        this.bo3LobbyReadyTimer?.stop();

        if (this.users.length === 2 && this.users.every((u) => u.ready)) {
            this.startNewGameAsync().catch((error) => {
                logger.error(
                    'Lobby: error starting the next Bo3 game after the lobby ready timer expired',
                    { error: { message: error.message, stack: error.stack }, lobbyId: this.id }
                );
            });
            return;
        }

        this.sendLobbyState();
    }

    /**
     * Called when the Bo3 transition timer expires. Auto-transitions both players to the next game.
     */
    private onBo3TransitionTimerExpired(): void {
        // Safety checks: ensure we're still in a valid state for transition
        if (!this.game || !this.game.isEnded) {
            logger.warn('Lobby: Bo3 transition timer expired but game is not in finished state', { lobbyId: this.id });
            return;
        }

        if (this.winHistory.gamesToWinMode !== GamesToWinMode.BestOfThree) {
            logger.warn('Lobby: Bo3 transition timer expired but not in Bo3 mode', { lobbyId: this.id });
            return;
        }

        if (this.bo3NextGameConfirmedBy && this.bo3NextGameConfirmedBy.size >= 2) {
            logger.warn('Lobby: Bo3 transition timer expired but both players already confirmed', { lobbyId: this.id });
            return;
        }

        if (this.isBo3SetDecided) {
            logger.warn('Lobby: Bo3 transition timer expired but the set has already ended', { lobbyId: this.id });
            return;
        }

        logger.info('Lobby: Bo3 transition timer expired, auto-transitioning to next game', { lobbyId: this.id });

        this.transitionToNextBo3Game('Time expired');
    }


    public sendGameState(game: Game, forceSend = false): void {
        // we send the game state to all users and spectators
        const spectatorSummary = this.getSpectatorSummary();
        for (const user of this.users) {
            if (user.socket && (user.socket.socket.connected || forceSend)) {
                user.socket.send('gamestate', this.buildGameState(game, user.id, spectatorSummary));
            }
        }
        for (const spectator of this.spectators) {
            if (spectator.socket && (spectator.socket.socket.connected || forceSend)) {
                this.sendSpectatorGameState(spectator.socket, game, spectator.id, spectatorSummary);
            }
        }
    }

    /**
     * Handle client request for message retransmit when gaps are detected.
     * Client calls this with (startIndex, endIndex) to get messages in that range.
     */
    private retransmitGameMessages(socket: Socket, startIndex: number, endIndex: number): void {
        this.sendRetransmitResponse(socket, startIndex, endIndex, (messages) => messages);
    }

    /** {@link retransmitGameMessages} for a spectator: the messages are always seen through {@link SpectatorView}. */
    private retransmitGameMessagesToSpectator(socket: Socket, startIndex: number, endIndex: number): void {
        this.sendRetransmitResponse(socket, startIndex, endIndex, (messages) => this.getSpectatorView().messages(messages));
    }

    /**
     * Sends the game messages from `startIndex` up to `endIndex`, as `view` shows them to the client asking. The indices
     * are in the client's own numbering of the log, which for a spectator starts where they joined
     * ({@link Game.startMessageLogAt}), and are kept within it. Answers each client at most as often as
     * {@link GameMessageResendLimit} allows.
     */
    private sendRetransmitResponse<T extends ISpectatorMessage>(
        socket: Socket,
        startIndex: number,
        endIndex: number,
        view: (messages: ISerializedMessage[]) => T[]
    ): void {
        rejectCommandUnless(this.game != null, CommandRejectionReason.NoGame, 'the lobby has no game');
        rejectCommandUnless(Number.isInteger(startIndex) && Number.isInteger(endIndex), CommandRejectionReason.InvalidArguments, 'the indices are not whole numbers');

        const userId = socket.user.getId();
        rejectCommandUnless(
            this.gameMessageResends.msUntilAllowed(userId, Lobby.GameMessageResendLimit.perWindow) === 0,
            CommandRejectionReason.RateLimited,
            'game messages were asked for again too often'
        );

        const range = this.game.getMessageRange(userId, startIndex, endIndex);

        logger.warn('Lobby: retransmitting game messages', { lobbyId: this.id, userId, requestedStart: startIndex, requestedEnd: endIndex, sentStart: range.startIndex, totalCount: range.totalCount });

        socket.send('retransmitResponse', {
            messages: view(range.messages),
            startIndex: range.startIndex,
            totalCount: range.totalCount
        });
        this.gameMessageResends.record(userId);
    }

    public sendLobbyState(forceSend = false): void {
        for (const user of this.users) {
            if (user.socket && (user.socket.socket.connected || forceSend)) {
                user.socket.send('lobbystate', this.getLobbyState(user));
            }
        }
    }

    private updateSetting(socket: Socket, ...args: any[]): void {
        // Expect the rematch mode to be passed as the first argument: 'reset' or 'regular'
        rejectCommandUnless(args.length === 2, CommandRejectionReason.InvalidArguments, 'expected a setting name and a value');
        const settingName = args[0];
        const settingValue = args[1];
        rejectCommandUnless(typeof settingName === 'string', CommandRejectionReason.InvalidArguments, 'the setting name is not a string');

        const user = this.getUser(socket.user.getId());
        rejectCommandUnless(user.id === this.lobbyOwnerId, CommandRejectionReason.NotAllowed, 'only the lobby\'s owner may change its settings');

        // the settings belong to a private lobby's pre-game screen, the only place the client offers them; public and quick
        // lobbies keep the policy they were made with
        rejectCommandUnless(this.isPrivate, CommandRejectionReason.NotAllowed, 'the settings can be changed only in a private lobby');

        // a game takes the lobby's undo mode when it starts, so a change while it is there, even ended (it can be undone
        // past its end), would reach only the next; a rematch or the next game of a set replaces it with none
        rejectCommandUnless(this.game == null, CommandRejectionReason.NotAllowed, 'the lobby settings cannot be changed while the lobby has a game');

        switch (settingName) {
            case LobbySettingKeys.RequestUndo:
                this.assertSettingType(settingName, settingValue, 'boolean');
                this.undoMode = settingValue ? UndoMode.Request : UndoMode.Free;
                this.gameChat.addAlert(AlertType.Warning, `{0} has ${settingValue ? 'enabled' : 'disabled'} undo confirmation`, this.lobbyChatPlayer(user));
                break;
            case LobbySettingKeys.AllowSpectators:
                this.assertSettingType(settingName, settingValue, 'boolean');
                this.allowSpectators = settingValue;
                this.gameChat.addAlert(AlertType.Warning, `{0} has ${settingValue ? 'enabled' : 'disabled'} spectation`, this.lobbyChatPlayer(user));
                break;
            default:
                throw new CommandRejectedError(CommandRejectionReason.InvalidArguments, 'not a lobby setting');
        }

        this.sendLobbyState();
    }

    private assertSettingType(settingName: string, settingValue: any, expectedType: string): void {
        rejectCommandUnless(typeof settingValue === expectedType, CommandRejectionReason.InvalidArguments, `the value of ${settingName} is not a ${expectedType}`);
    }

    /**
     * Sends a `requestScreenResolution` socket event to every connected player at game start.
     * Players reply via the `reportScreenResolution` lobby command, which logs the result.
     */
    private requestScreenResolutionsForGameStart(): void {
        for (const user of this.users) {
            try {
                user.socket?.send('requestScreenResolution');
            } catch (error) {
                logger.warn('Lobby: failed to send requestScreenResolution to user', {
                    lobbyId: this.id,
                    userId: user.id,
                    error: { message: error?.message, stack: error?.stack },
                });
            }
        }
    }

    /**
     * Lobby command handler invoked by clients in response to `requestScreenResolution`.
     * Logs the player's screen resolution as a structured field for log aggregation.
     */
    private reportScreenResolution(socket: Socket, payload: any): void {
        const userId = socket.user.getId();
        const user = this.getUser(userId);
        if (!user || !this.game) {
            return;
        }

        const width = payload?.width;
        const height = payload?.height;
        if (
            !Number.isInteger(width) || !Number.isInteger(height) ||
            width <= 0 || height <= 0
        ) {
            throw new CommandRejectedError(CommandRejectionReason.InvalidArguments, 'the screen resolution is not two positive whole numbers');
        }

        logger.info(`[Lobby] Player screen resolution at game start: ${width}x${height}`, {
            lobbyId: this.id,
            gameId: this.game.id,
            userId,
            username: user.username,
            screenResolution: { width, height },
        });
    }

    private async submitReport(socket: Socket, ...args: any[]): Promise<void> {
        rejectCommandUnless(EnumHelpers.isEnumValue(args[0], ReportType), CommandRejectionReason.InvalidArguments, 'not a kind of report');
        const reportType = args[0] as ReportType;
        const reportMessage = args[1];
        const playerReportType = Object.values(PlayerReportType).includes(args[2]) ? args[2] as PlayerReportType : null;
        const resultEvent = reportType === ReportType.BugReport ? 'bugReportResult' : 'playerReportResult';
        const reportLabel = reportType === ReportType.BugReport ? 'bug report' : 'player report';

        // the client only offers reports to logged-in players, and player reports only against logged-in opponents
        const sender = this.users.find((u) => u.id === socket.user.getId());
        const opponentUser = this.users.find((u) => u.id !== socket.user.getId());
        if ((sender && this.isLobbyUserAnonymous(sender)) ||
          (reportType === ReportType.PlayerReport && opponentUser && this.isLobbyUserAnonymous(opponentUser))) {
            logger.warn(`Lobby (submitReport): dropped ${reportLabel} from user ${socket.user.getId()}: anonymous reporter or reported player`, {
                lobbyId: this.id,
                userId: socket.user.getId(),
            });
            socket.send(resultEvent, {
                id: uuid(),
                success: false,
                message: 'Please log in to submit reports',
            });
            return;
        }

        const modActionService = this.server.modActionService;
        if (!modActionService) {
            logger.error('Lobby (submitReport): mod action service unavailable, allowing report without checking restrictions', {
                lobbyId: this.id,
                userId: socket.user.getId(),
            });
        } else if (modActionService.isReportingDisabled(socket.user.getId())) {
            logger.info(`Lobby (submitReport): Blocked ${reportLabel} from ${socket.user.getId()}, reporting is disabled`, {
                lobbyId: this.id,
                userId: socket.user.getId(),
            });
            socket.send(resultEvent, {
                id: uuid(),
                success: false,
                message: 'Reporting has been disabled for your account'
            });
            return;
        }

        try {
            let parsedDescription = '';
            let screenResolution = null;
            let viewport = null;

            if (reportMessage && typeof reportMessage === 'object') {
                parsedDescription = typeof reportMessage.description === 'string' ? reportMessage.description : '';
                // Sent by the client as-is (bug reports only); anything that is not a plain size is dropped
                screenResolution = ReportDimensionsSchema.safeParse(reportMessage.screenResolution).data ?? null;
                viewport = ReportDimensionsSchema.safeParse(reportMessage.viewport).data ?? null;
            } else {
                parsedDescription = typeof reportMessage === 'string' ? reportMessage : '';
            }

            const gameState = this.game
                ? this.game.captureGameState(socket.user.getId())
                : { phase: 'action', player1: {}, player2: {} };

            let gameMessages: ISerializedMessage[];
            let chatMessages: ISerializedMessage[] | undefined;
            let opponent: { id: string; username: string };
            if (this.game) {
                const opponentObject = this.game.getPlayers().find((u) => u.id !== socket.user.getId());
                opponent = { id: opponentObject.id, username: opponentObject.user.username };
                // A player report keeps chat in its own log, so its game log leaves the chat out
                gameMessages = reportType === ReportType.BugReport ? this.game.getLogMessages() : this.game.gameChat.getGameLogMessages();
                if (reportType === ReportType.PlayerReport) {
                    chatMessages = this.game.gameChat.getPlayerChatMessages();
                }
            } else {
                // this is for lobby player reports
                const opponentObject = this.users.find((u) => u.id !== socket.user.getId());
                if (opponentObject) {
                    opponent = { id: opponentObject.id, username: opponentObject.username };
                } else {
                    throw new Error(`${reportLabel} failed since opponent wasn't found`);
                }
                gameMessages = reportType === ReportType.BugReport ? this.gameChat.messages : this.gameChat.getGameLogMessages();
                chatMessages = this.gameChat.getPlayerChatMessages();
            }

            // Player reports are stored for the mod tools dashboard and, while the dashboard is rolling out,
            // also sent to Discord as a backup. The report counts as sent if either of them takes it.
            if (reportType === ReportType.PlayerReport) {
                const [storeResult, discordResult] = await Promise.allSettled([
                    this.server.playerReportService.createReportAsync({
                        reporter: { id: socket.user.getId(), username: socket.user.getUsername() },
                        reportedPlayer: opponent,
                        offense: playerReportType ?? PlayerReportType.Other,
                        description: parsedDescription,
                        lobbyId: this.id,
                        gameId: this.game?.id,
                        gameFormat: String(this.gameFormat),
                        matchType: String(this.matchmakingType),
                        gameStepsSinceLastUndo: this.game?.snapshotManager.gameStepsSinceLastUndo,
                        // Screen and viewport size are only kept for bug reports; a player report does not need them
                        gameMessages,
                        chatMessages: chatMessages ?? [],
                    }),
                    // async so that a throw while formatting rejects this leg alone instead of the whole report
                    (async () => await this.discordDispatcher.formatAndSendReportAsync(
                        this.discordDispatcher.formatReport(
                            parsedDescription,
                            gameState,
                            playerReportType,
                            socket.user,
                            opponent,
                            // The Discord copy keeps its original layout: the game log with the chat interleaved
                            (this.game ? this.game.gameChat : this.gameChat).messages,
                            this.id,
                            this.gameFormat,
                            this.matchmakingType,
                            this.game?.snapshotManager.gameStepsSinceLastUndo,
                            this.game?.id,
                            screenResolution,
                            viewport,
                            chatMessages
                        ),
                        reportType
                    ))(),
                ]);

                if (storeResult.status === 'rejected') {
                    logger.error('Lobby (submitReport): failed to store player report for the mod tools', {
                        error: { message: storeResult.reason?.message, stack: storeResult.reason?.stack },
                        lobbyId: this.id,
                        userId: socket.user.getId(),
                    });
                }
                // the dispatcher logs its own failures
                const sentToDiscord = discordResult.status === 'fulfilled' && !!discordResult.value;
                if (storeResult.status === 'rejected' && !sentToDiscord) {
                    throw new Error(`${reportLabel} could neither be stored nor sent to Discord. See logs for details.`);
                }

                socket.send(resultEvent, {
                    id: uuid(),
                    success: true,
                    message: `Successfully sent ${reportLabel}`
                });
                this.sendLobbyState();
                return;
            }

            const report = this.discordDispatcher.formatReport(
                parsedDescription,
                gameState,
                null,
                socket.user,
                opponent,
                gameMessages,
                this.id,
                this.gameFormat,
                this.matchmakingType,
                this.game?.snapshotManager.gameStepsSinceLastUndo,
                this.game?.id,
                screenResolution,
                viewport,
                undefined,
                this.game?.getErrorHistory()
            );

            const success = await this.discordDispatcher.formatAndSendReportAsync(report, reportType);
            if (!success) {
                throw new Error(`${reportLabel} failed to send to discord. See logs for details.`);
            }
            const existingUser = this.users.find((u) => u.id === socket.user.getId());
            existingUser.reportedBugs += 1;

            socket.send(resultEvent, {
                id: uuid(),
                success: true,
                message: `Successfully sent ${reportLabel}`
            });

            this.game.addAlert(
                AlertType.Notification,
                `{0} has submitted a ${reportLabel}`,
                this.game.getPlayerById(existingUser.id)
            );

            this.sendLobbyState();
        } catch (error) {
            logger.error(`Error processing ${reportLabel}`, {
                error: { message: error.message, stack: error.stack },
                lobbyId: this.id,
                userId: socket.user.id
            });

            socket.send(resultEvent, {
                id: uuid(),
                success: false,
                message: `An error occurred while processing your ${reportLabel}.`
            });
        }
    }
}

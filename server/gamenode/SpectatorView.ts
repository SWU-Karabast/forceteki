import type { ISerializedMessage } from '../game/Interfaces';
import type { CardPool, SwuGameFormat } from '../game/core/Constants';
import { ChatObjectType, GamesToWinMode } from '../game/core/Constants';
import { GameChat } from '../game/core/chat/GameChat';
import type { IClientWinHistory, MatchmakingType } from './Lobby';

/** How a spectator sees one of the players: by seat, never by account. */
export interface ISpectatorSeat {

    /** Stands in for the player's account id everywhere it appears. */
    id: string;

    /** Stands in for the player's username. */
    name: string;
}

/** The parts of a game a {@link SpectatorView} reads: its players, in seat order. */
export interface ISpectatedGame {
    getPlayers(): readonly { id: string; name: string }[];
}

/** The parts of a `gamestate` (from `Game.getState`) that a {@link SpectatorView} rewrites. */
export interface ISpectatedGameState {

    /** Each player's state, keyed by account id. */
    players?: Record<string, object>;

    /** The winners' usernames. */
    winners?: readonly string[];

    /**
     * The game log and player chat since the participant was last sent a state. Once a server error has ended the
     * game, a single string saying so.
     */
    newMessages?: readonly (ISerializedMessage | string)[];
}

/** What a {@link ISpectatorRedactedMessage} stands in for. */
export enum SpectatorRedactedContent {

    /** A chat message one player sent the other. */
    PlayerChat = 'playerChat',
}

/**
 * Stands in for a message a spectator may not see, such as the players' chat, at the same place in the game log. The
 * client keeps its copy of the log in step by position and asks for a resend when one is missing, so a redacted
 * message is replaced, never left out. The client shows nothing for it.
 */
export interface ISpectatorRedactedMessage {
    date: Date;
    message: { redacted: SpectatorRedactedContent };
}

/** One entry of the game log as a spectator is sent it. */
export type ISpectatorMessage = ISerializedMessage | ISpectatorRedactedMessage;

/** The account a spectator is told a player's state belongs to: the player's seat. */
export interface ISpectatorUser {

    /** The seat's id (`player-1`), in place of the account id. */
    id: string;

    /** The seat's name (`Player 1`), in place of the username. */
    username: string;
}

/** One player's state in a spectator's `gamestate`: named by seat, with no account fields. */
export interface ISpectatorPlayerState {
    name: string;
    user: ISpectatorUser;

    /** The rest of the player's state, as the players are sent it, with account ids replaced by seat ids. */
    [field: string]: unknown;
}

/** A `gamestate` as a spectator is sent it. */
export interface ISpectatorGameState {

    /** Each player's state, keyed by seat id. */
    players?: Record<string, ISpectatorPlayerState>;

    /** The winners' seat names (`Player 1`). */
    winners?: string[];

    /** The game log since the spectator was last sent a state, with the players' chat redacted. */
    newMessages?: (ISpectatorMessage | string)[];

    /** The rest of the game state, as the players are sent it, with account ids replaced by seat ids. */
    [field: string]: unknown;
}

/** The parts of a `lobbystate` (from `Lobby.getLobbyState`) that a {@link SpectatorView} passes on to a spectator. */
export interface ISpectatedLobbyState {
    id: string;
    gameOngoing: boolean;
    gameType: MatchmakingType;
    gameFormat: SwuGameFormat;
    cardPool: CardPool;
    isPrivate: boolean;
    winHistory: IClientWinHistory;
    settings: { allowSpectators: boolean };
}

/**
 * A `lobbystate` as a spectator is sent it: the facts its client reads while watching, with `winHistory` by seat
 * (ids as seat ids, and `playerNames` naming each seat). Nothing else in the lobby state is sent.
 */
export interface ISpectatorLobbyState extends ISpectatedLobbyState {

    /** Always empty: a spectator is not sent the lobby's users, but the client reads this without checking it is there. */
    users: [];

    /** Always empty: a spectator is not sent the lobby chat, but the client reads this without checking it is there. */
    gameChat: { messages: []; typingState: Record<string, never> };
}

/**
 * What a spectator is sent, built from what the players are sent. A spectator sees each player by seat ("Player 1",
 * "Player 2"), never by name, user id or cosmetics, so that nobody can link a game they watched to an account. The
 * players' chat with each other is theirs alone: a spectator is sent a {@link ISpectatorRedactedMessage} in its place.
 * A spectator who joins a game under way is sent only the end of its log ({@link logStartForJoiningSpectator}).
 *
 * The Lobby sends a spectator nothing that has not been through here, and the state captures record the spectator's
 * state through here too, so the captures stay the record of what a spectator receives.
 *
 * Every value is copied, never changed in place: the game's messages are shared with the players' states.
 */
export class SpectatorView {
    /**
     * How many game log entries from before they joined a spectator is shown, besides the players' chat
     * ({@link logStartForJoiningSpectator}). Nothing logged earlier is sent to them.
     */
    public static readonly LogEntriesBeforeJoin = 10;

    private readonly seatsByPlayerId = new Map<string, ISpectatorSeat>();
    private readonly seatsByName = new Map<string, ISpectatorSeat>();

    private constructor(players: readonly { id: string; name: string }[]) {
        players.forEach((player, index) => {
            const seat = SpectatorView.seatAt(index);
            this.seatsByPlayerId.set(player.id, seat);

            // TODO: the game records its winners only by name, so when both players share a name `winners` can't tell
            // them apart. Keeping the first seat matches how the Lobby credits that win (`recordGameResult`); map
            // winners by id once the engine records them that way (#3219)
            if (!this.seatsByName.has(player.name)) {
                this.seatsByName.set(player.name, seat);
            }
        });
    }

    /**
     * Where the game log starts for a spectator who joins a game already under way: far enough back to show them the last
     * {@link LogEntriesBeforeJoin} entries they can see, or at the start of the log if it has fewer. The players' chat does
     * not count toward them, since a spectator sees nothing of it, but any inside that stretch is still sent, redacted,
     * so the spectator's copy of the log stays in step with the server's.
     */
    public static logStartForJoiningSpectator(messages: readonly ISerializedMessage[]): number {
        let visibleEntries = 0;
        for (let index = messages.length - 1; index >= 0; index--) {
            if (!GameChat.isPlayerChatMessage(messages[index])) {
                visibleEntries++;
                if (visibleEntries === SpectatorView.LogEntriesBeforeJoin) {
                    return index;
                }
            }
        }
        return 0;
    }

    /** The seat of the player at `index` (from 0) in the order the game lists its players. */
    public static seatAt(index: number): ISpectatorSeat {
        return { id: `player-${index + 1}`, name: `Player ${index + 1}` };
    }

    /**
     * The view of `game`, with seats in the order the game lists its players (the order the client numbers them in).
     * Between games, the view of the last game still seats its players, so the score is told by the same seats.
     */
    public static of(game: ISpectatedGame): SpectatorView {
        return new SpectatorView(game.getPlayers());
    }

    /** A `gamestate` for a spectator, from `Game.getState` for that spectator. */
    public gameState(state: ISpectatedGameState): ISpectatorGameState {
        const { newMessages, ...rest } = state;
        const projected = this.withSeatIds(rest) as ISpectatorGameState;
        if (newMessages) {
            projected.newMessages = newMessages.map((entry) => (typeof entry === 'string' ? entry : this.message(entry)));
        }

        for (const [playerId, seat] of this.seatsByPlayerId) {
            const player = projected.players?.[seat.id];
            if (player && state.players?.[playerId]) {
                player.name = seat.name;
                player.user = { id: seat.id, username: seat.name };
            }
        }

        if (Array.isArray(state.winners)) {
            projected.winners = state.winners.map((name) => this.seatsByName.get(name)?.name ?? name);
        }

        return projected;
    }

    /** Game log entries for a spectator, as `retransmitGameMessages` sends them: each seen through {@link message}. */
    public messages(messages: readonly ISerializedMessage[]): ISpectatorMessage[] {
        return messages.map((entry) => this.message(entry));
    }

    /**
     * A `lobbystate` for a spectator, from `Lobby.getLobbyState` with no user. A spectator takes no part in the lobby
     * (no decks, no lobby chat, no settings, no rematch), so it is sent only the facts its client reads while
     * watching: whether a game is on and what kind of game it is, and the score so far, by seat. Anything added to
     * the lobby state reaches a spectator only once it is added here and to {@link ISpectatorLobbyState}.
     */
    public lobbyState(lobbyState: ISpectatedLobbyState): ISpectatorLobbyState {
        return {
            id: lobbyState.id,
            gameOngoing: lobbyState.gameOngoing,
            gameType: lobbyState.gameType,
            gameFormat: lobbyState.gameFormat,
            cardPool: lobbyState.cardPool,
            isPrivate: lobbyState.isPrivate,
            winHistory: this.winHistory(lobbyState.winHistory),
            settings: { allowSpectators: lobbyState.settings.allowSpectators },

            // the client reads these without checking they are there, so they are sent, empty
            users: [],
            gameChat: { messages: [], typingState: {} },
        };
    }

    /**
     * One game log entry for a spectator, in a `gamestate` or a resend alike: a player's chat message is redacted, and
     * any other entry names the players by seat.
     */
    private message(entry: ISerializedMessage): ISpectatorMessage {
        if (GameChat.isPlayerChatMessage(entry)) {
            return { date: entry.date, message: { redacted: SpectatorRedactedContent.PlayerChat } };
        }
        return this.withSeatIds(entry) as ISerializedMessage;
    }

    /** A lobby's `winHistory` with the players by seat: ids as seat ids, and `playerNames` naming each seat. */
    private winHistory(winHistory: IClientWinHistory): IClientWinHistory {
        const projected = this.withSeatIds(winHistory) as IClientWinHistory;
        if (projected.gamesToWinMode === GamesToWinMode.BestOfThree && projected.playerNames) {
            const seatsById = new Map([...this.seatsByPlayerId.values()].map((seat) => [seat.id, seat]));
            projected.playerNames = Object.fromEntries(
                Object.keys(projected.playerNames)
                    .filter((seatId) => seatsById.has(seatId))
                    .map((seatId) => [seatId, seatsById.get(seatId).name])
            );
        }
        return projected;
    }

    /**
     * A copy of `value` with every account id, as a value or as a key, replaced by its seat's id, and each player
     * named in a message (a `player` or `playerChat` part) named by seat. Account ids are UUIDs, so a value that
     * equals one is that id.
     */
    private withSeatIds(value: unknown): unknown {
        if (typeof value === 'string') {
            return this.seatsByPlayerId.get(value)?.id ?? value;
        }
        if (Array.isArray(value)) {
            return value.map((item) => this.withSeatIds(item));
        }
        if (value === null || typeof value !== 'object' || value instanceof Date) {
            return value;
        }

        const copy: Record<string, unknown> = {};
        for (const [key, item] of Object.entries(value)) {
            copy[this.seatsByPlayerId.get(key)?.id ?? key] = this.withSeatIds(item);
        }

        const namedPlayerSeat = SpectatorView.isPlayerPart(value) ? this.seatsByPlayerId.get(value.id) : undefined;
        if (namedPlayerSeat) {
            copy.name = namedPlayerSeat.name;
        }

        return copy;
    }

    private static isPlayerPart(value: object): value is { id: string; type: ChatObjectType } {
        const type = (value as { type?: unknown }).type;
        return (type === ChatObjectType.Player || type === ChatObjectType.PlayerChat) && typeof (value as { id?: unknown }).id === 'string';
    }
}

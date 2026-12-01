import type { SwuGameFormat } from './Constants';
import type { Lobby } from '../../gamenode/Lobby';
import type { IUser } from '../../Settings';
import type { CardDataGetter } from '../../utils/cardData/CardDataGetter';
import type { Attack } from './attack/Attack';
import type { EventWindow } from './event/EventWindow';
import type { Game } from './Game';
import type { AbilityResolver } from './gameSteps/AbilityResolver';
import type { ActionWindow } from './gameSteps/ActionWindow';
import type { UiPrompt } from './gameSteps/prompts/UiPrompt';
import type { UndoMode } from './snapshot/SnapshotManager';
import type { IScheduler } from '../../utils/IScheduler';
import { Contract } from './utils/Contract';

/** The match (a series of games, such as a best of three) a game is part of, and which game of it the game is. */
export interface IGameMatch {

    /** The host's own id for the match. Never published: the SWU-PGN writer hashes it into the `Match` tag. */
    id: string;

    /** 1 for the first game of the match. */
    gameNumber: number;
}

export interface GameConfiguration {
    id: string;
    owner: string;
    players: IUser[];
    spectators?: IUser[];
    allowSpectators: boolean;

    /** The deck/rules format being played. Defaults to Premier when omitted. */
    format?: SwuGameFormat;
    cardDataGetter: CardDataGetter;

    /**
     * Card titles legal in this game's format and card pool, used to restrict "name a card" options.
     * When omitted, every card title is available.
     */
    legalCardTitles?: ReadonlySet<string>;
    useActionTimer?: boolean;
    pushUpdate: () => void;

    /** Supplies timers and the clock. Callbacks scheduled through it are error-guarded. */
    scheduler: IScheduler;
    undoMode?: UndoMode;

    /** Player ID who gets to choose who starts with initiative, or undefined for random selection */
    preselectedFirstPlayerId?: string;

    /** The match this game is part of. A lobby gives one to every game it starts; a test game has none. */
    match?: IGameMatch;

    /** Callback to forfeit a Bo3 set when a player times out during a game. Only provided for Bo3 matches. */
    onBo3SetForfeit?: (losingPlayerId: string, game: Game) => void;
}

export interface ICurrentlyResolving {
    abilityResolver?: AbilityResolver;
    actionWindow?: ActionWindow;
    attack?: Attack;
    eventWindow?: EventWindow;
    openPrompt?: UiPrompt;
}

export function validateGameConfiguration(configuration: GameConfiguration): void {
    Contract.assertNotNullLike(configuration.id);
    Contract.assertNotNullLike(configuration.owner);
    Contract.assertNotNullLike(configuration.players);
    Contract.assertNotNullLike(configuration.cardDataGetter);
    Contract.assertNotNullLike(configuration.pushUpdate);
    Contract.assertNotNullLike(configuration.scheduler);
}

export interface GameOptions {
    router: Lobby;
}

export function validateGameOptions(options: GameOptions): void {
    Contract.assertNotNullLike(options.router);
}
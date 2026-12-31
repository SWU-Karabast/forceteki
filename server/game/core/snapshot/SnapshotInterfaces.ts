import type { Card } from '../card/Card';
import type { PhaseName, RollbackRoundEntryPoint, RollbackSetupEntryPoint, SnapshotType } from '../Constants';
import type { GameObjectId } from '../GameObjectUtils';
import type { Player } from '../Player';
import type { IRandomness } from '../Randomness';

export interface ISnapshotSettingsBase {
    type: SnapshotType;
}

export interface IActionSnapshotSettings extends ISnapshotSettingsBase {
    type: SnapshotType.Action;
    playerId: string;
}

export interface IManualSnapshotSettings extends ISnapshotSettingsBase {
    type: SnapshotType.Manual;
    playerId: string;
}

export interface IPhaseSnapshotSettings extends ISnapshotSettingsBase {
    type: SnapshotType.Phase;
    phaseName: PhaseName;
}

export interface IQuickSnapshotSettings extends ISnapshotSettingsBase {
    type: SnapshotType.Quick;
    playerId: string;
}

export type ISnapshotSettings = IActionSnapshotSettings | IPhaseSnapshotSettings | IManualSnapshotSettings | IQuickSnapshotSettings;

export interface IGetActionSnapshotSettings extends IActionSnapshotSettings {

    /**
     * Optional offset to indicate how far back in the action history to go.
     * 0 is beginning of player's current / most recent action, -1 is the most recent snapshot before that, etc.
     *
     * Defaults to 0 (most recent / current snapshot).
     */
    actionOffset?: number;
}

export interface IGetManualSnapshotSettings extends IManualSnapshotSettings {
    snapshotId: number;
}

export interface IGetPhaseSnapshotSettings extends IPhaseSnapshotSettings {

    /**
     * Optional offset to indicate how far back in the phase history to go.
     * 0 is beginning of current / most recent phase, -1 is the most recent snapshot before that, etc.
     *
     * Defaults to 0 (most recent / current snapshot).
     */
    phaseOffset?: number;
}

export type IGetSnapshotSettings = IGetActionSnapshotSettings | IGetManualSnapshotSettings | IGetPhaseSnapshotSettings | IQuickSnapshotSettings;

interface IRollbackResultBase {
    success: boolean;
}

export enum RollbackEntryPointType {
    Setup = 'setup',
    Round = 'round',
}

export interface IRollbackSetupEntryPoint {
    type: RollbackEntryPointType.Setup;
    entryPoint: RollbackSetupEntryPoint;
}

export interface IRollbackRoundEntryPoint {
    type: RollbackEntryPointType.Round;
    entryPoint: RollbackRoundEntryPoint;
}

interface IRollbackResultSuccess extends IRollbackResultBase {
    success: true;
    entryPoint: IRollbackSetupEntryPoint | IRollbackRoundEntryPoint;
    rolledPastGameEnd: boolean;
}

interface IRollbackResultFailure extends IRollbackResultBase {
    success: false;
}

export interface ICanRollBackResult {

    /** The snapshot the rollback would go back to, or `null` when there is none: nothing to undo */
    snapshot: ISnapshotProperties | null;
    requiresConfirmation: boolean;
    isSameTimepoint?: boolean;
}

export type IRollbackResult = IRollbackResultSuccess | IRollbackResultFailure;

export interface ISnapshotProperties {
    roundNumber: number;
    actionNumber: number;
    currentPhase: PhaseName;
    snapshotId: number;
    requiresConfirmationToRollback: boolean;
    timepoint: SnapshotTimepoint;
    timepointNumber: number;
    nextSnapshotIsSamePlayer?: boolean;
}

export enum SnapshotTimepoint {
    StartOfPhase = 'startOfPhase',
    EndOfPhase = 'endOfPhase',
    Action = 'action',
    Mulligan = 'mulligan',
    SetupResource = 'setupResource',
    RegroupResource = 'regroupResource',
    RegroupReadyCards = 'regroupReadyCards',
}

export interface IGameSnapshot {
    id: number;
    lastGameObjectId: number;
    actionNumber: number;
    roundNumber: number;
    phase: PhaseName;
    timepoint: SnapshotTimepoint;
    timepointNumber: number;
    activePlayerId?: string;

    gameState: Buffer;
    states: Buffer;
    rngState: IRandomness['rngState'];

    requiresConfirmationToRollback: boolean;
    nextSnapshotIsSamePlayer?: boolean;
}

export interface IGameState {
    roundNumber: number;
    initialFirstPlayer: GameObjectId<Player> | null;
    initiativeChooser: GameObjectId<Player> | null;
    initiativePlayer: GameObjectId<Player> | null;
    actionPhaseActivePlayer: GameObjectId<Player> | null;
    isInitiativeClaimed: boolean;
    isPlanCounterClaimed?: boolean;
    isBlastCounterClaimed?: boolean;
    planCounterClaimedByPlayer?: GameObjectId<Player> | null;
    blastCounterClaimedByPlayer?: GameObjectId<Player> | null;
    allCards: GameObjectId<Card>[];
    actionNumber: number;
    lastGameEventId: number;
    readonly winnerNames: string[];
    currentPhase: PhaseName | null;
    prevActionPhasePlayerPassed: boolean | null;
    movedCards: GameObjectId<Card>[];
}

/**
 * What an undo would do if the player asked for it now, for each undo button the client shows (the quick undo, and each
 * phase of "Advanced Undo"): a client enables a button only on `FreeUndoAvailable` or `RequestUndoAvailable`.
 */
export enum QuickUndoAvailableState {
    NoSnapshotAvailable = 'noSnapshotAvailable',
    UndoRequestsBlocked = 'undoRequestsBlocked',
    FreeUndoAvailable = 'freeUndoAvailable',
    RequestUndoAvailable = 'requestUndoAvailable',
    WaitingForConfirmation = 'waitingForConfirmation',
}

/** What became of an undo a player asked for (`Game.rollbackToSnapshot`). */
export enum UndoOutcome {

    /** Rolled back at once. */
    RolledBack = 'rolledBack',

    /** The opponent was asked to allow it. */
    Requested = 'requested',

    /** Not allowed, and nothing changed: undo off, the game over, a request already open, nothing to undo, or the player's requests blocked. */
    Refused = 'refused',

    /** Allowed, but the rollback failed: the game restored what it could and reported the error. */
    Failed = 'failed',
}

/**
 * What a player is shown of the undo they can make, in their game state as `availableSnapshots` (`null` when undo is off).
 * Once a game has ended in a way that cannot be undone, only `quickSnapshotAvailable` and `phaseSnapshotsAvailable` are
 * sent, each saying there is nothing to undo.
 */
export interface IAvailableSnapshotsState {
    quickSnapshotAvailable: QuickUndoAvailableState;

    /** What an undo to the start of the latest action or regroup phase ("Advanced Undo") would do now. */
    phaseSnapshotsAvailable: IPhaseUndoAvailableStates;
    startOfCurrentAction?: boolean;
    actionSnapshots?: number;
    actionPhaseSnapshots?: number;
    regroupPhaseSnapshots?: number;
}

/** {@link IAvailableSnapshotsState.phaseSnapshotsAvailable}: one state per phase "Advanced Undo" offers. */
export interface IPhaseUndoAvailableStates {
    action: QuickUndoAvailableState;
    regroup: QuickUndoAvailableState;
}

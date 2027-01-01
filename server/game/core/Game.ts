import { EventEmitter } from 'events';

import type { IScheduler } from '../../utils/IScheduler';
import { ByoyomiTimer } from './actionTimer/ByoyomiTimer';
import { GameChat } from './chat/GameChat';
import type { MsgArg } from './chat/GameChat';
import { MessageLogPositions } from './chat/MessageLogPositions';
import type { IParticipantMessageRange } from './chat/MessageLogPositions';
import { OngoingEffectEngine } from './ongoingEffect/OngoingEffectEngine';
import { Player } from './Player';
import { AnonymousSpectator } from '../../AnonymousSpectator';
import { GamePipeline } from './GamePipeline';
import { SetupPhase } from './gameSteps/phases/SetupPhase';
import { ActionPhase } from './gameSteps/phases/ActionPhase';
import { RegroupPhase } from './gameSteps/phases/RegroupPhase';
import { SimpleStep } from './gameSteps/SimpleStep';
import MenuPrompt from './gameSteps/prompts/MenuPrompt';
import HandlerMenuPrompt from './gameSteps/prompts/HandlerMenuPrompt';
import { OptionalTriggerPrompt } from './gameSteps/prompts/OptionalTriggerPrompt';
import type { IOptionalTriggerPromptProperties } from './gameSteps/prompts/OptionalTriggerPrompt';
import { ActionSelectionPrompt } from './gameSteps/prompts/ActionSelectionPrompt';
import type { IActionSelectionPromptProperties } from './gameSteps/prompts/ActionSelectionPrompt';
import { ModalEffectSelectionPrompt } from './gameSteps/prompts/ModalEffectSelectionPrompt';
import type { IModalEffectSelectionPromptProperties } from './gameSteps/prompts/ModalEffectSelectionPrompt';
import GameOverPrompt from './gameSteps/prompts/GameOverPrompt';
import * as GameSystems from '../gameSystems/GameSystemLibrary';
import { GameEvent } from './event/GameEvent';
import type { OngoingEffect } from './ongoingEffect/OngoingEffect';
import { EventWindow, SubwindowEventHandlingMode, TriggerHandlingMode } from './event/EventWindow';
import { TriggeredAbilityWindow } from './gameSteps/abilityWindow/TriggeredAbilityWindow';
import { AbilityResolver } from './gameSteps/AbilityResolver';
import type { PreResolvedOptionalChoice } from './gameSteps/AbilityResolver';
import { AbilityContext } from './ability/AbilityContext';
import { Contract } from './utils/Contract';
import { cards } from '../cards/Index';

import {
    AlertType,
    EffectName,
    EventName,
    GameEndReason,
    GameErrorSeverity,
    PhaseName,
    RollbackRoundEntryPoint,
    RollbackSetupEntryPoint,
    SnapshotType,
    SwuGameFormat,
    TokenCardName,
    TokenUpgradeName,
    TokenUnitName,
    Trait,
    WildcardCardType,
    WildcardZoneName,
    ZoneName
} from './Constants';
import type { ClaimCounterType, PlayerOptionSetting, PlotRevealStatus, TokenName } from './Constants';
import { StateWatcherRegistrar } from './stateWatcher/StateWatcherRegistrar';
import { DistributeAmongTargetsPrompt } from './gameSteps/prompts/DistributeAmongTargetsPrompt';
import HandlerMenuMultipleSelectionPrompt from './gameSteps/prompts/HandlerMenuMultipleSelectionPrompt';
import { DropdownListPrompt } from './gameSteps/prompts/DropdownListPrompt';
import type { IDropdownListPromptProperties } from './gameSteps/prompts/DropdownListPrompt';
import { NumberPrompt } from './gameSteps/prompts/NumberPrompt';
import type { INumberPromptProperties } from './gameSteps/prompts/NumberPrompt';
import { UnitPropertiesCard } from './card/propertyMixins/UnitProperties';
import type { Card } from './card/Card';
import { GroundArenaZone } from './zone/GroundArenaZone';
import { SpaceArenaZone } from './zone/SpaceArenaZone';
import { AllArenasZone } from './zone/AllArenasZone';
import type { IAllArenasZoneCardFilterProperties, IAllArenasSpecificTypeCardFilterProperties } from './zone/AllArenasZone';
import { SelectCardPrompt } from './gameSteps/prompts/SelectCardPrompt';
import { DisplayCardsWithButtonsPrompt } from './gameSteps/prompts/DisplayCardsWithButtonsPrompt';
import { DisplayCardsForSelectionPrompt } from './gameSteps/prompts/DisplayCardsForSelectionPrompt';
import { DisplayCardsBasicPrompt } from './gameSteps/prompts/DisplayCardsBasicPrompt';
import { PassDelayPrompt } from './gameSteps/prompts/PassDelayPrompt';
import type { IPassDelayPromptProperties } from './gameSteps/prompts/PassDelayPrompt';
import { validateGameConfiguration, validateGameOptions } from './GameInterfaces';
import type { GameConfiguration, GameOptions, ICurrentlyResolving, IInitiativeChooser } from './GameInterfaces';
import type { GameObjectBase } from './GameObjectBase';
import { Helpers } from './utils/Helpers';
import type { CostAdjuster } from './cost/CostAdjuster';
import { defaultCostPaymentRecoveryPolicy } from './cost/CostPaymentRecovery';
import type { ICostPaymentRecoveryPolicy, ICostPaymentRecoveryRequest } from './cost/CostPaymentRecovery';
import { logger } from '../../logger';
import { SnapshotManager, UndoMode } from './snapshot/SnapshotManager';
import { LkiRegistry } from './lki/LkiRegistry';
import type { ICardStateInternal } from './lki/CardStateGetter';
import { CardStateGetter } from './lki/CardStateGetter';
import { getAbilityHelper } from '../AbilityHelper';
import type { IAbilityHelper } from '../AbilityHelper';
import { PhaseInitializeMode } from './gameSteps/phases/Phase';
import { Randomness } from './Randomness';
import type { IRandomness } from './Randomness';
import { RollbackEntryPointType, QuickUndoAvailableState, UndoOutcome } from './snapshot/SnapshotInterfaces';
import type {
    IGameState,
    IGetSnapshotSettings,
    ICanRollBackResult,
    IRollbackSetupEntryPoint,
    IRollbackRoundEntryPoint
} from './snapshot/SnapshotInterfaces';
import type { Lobby } from '../../gamenode/Lobby';
import { GameStatisticsLogger } from '../../gameStatistics/GameStatisticsTracker';
import type { IGameStatisticsTracker } from '../../gameStatistics/GameStatisticsTracker';
import type { UiPrompt } from './gameSteps/prompts/UiPrompt';
import { PerGameUndoLimit, UnlimitedUndoLimit } from './snapshot/UndoLimit';
import type { UndoLimit } from './snapshot/UndoLimit';
import UndoConfirmationPrompt from './gameSteps/prompts/UndoConfirmationPrompt';
import type { AdditionalPhaseEffect } from './ongoingEffect/effectImpl/AdditionalPhaseEffect';
import type { IStep } from './gameSteps/IStep';
import type { ITokenCard } from './card/propertyMixins/Token';
import type { IClientUIProperties, IGameErrorHistory, IGameErrorRecord, ISerializedGameState } from '../Interfaces';
import type {
    IDisplayCardsWithButtonsPromptProperties,
    IDisplayCardsSelectProperties,
    IDisplayCardsBasicPromptProperties,
    ISelectCardPromptProperties,
    IDistributeAmongTargetsPromptProperties,
    IStatefulPromptResults
} from './gameSteps/PromptInterfaces';
import type { CardDataGetter } from '../../utils/cardData/CardDataGetter';
import type { ITokenCardsData } from '../../utils/cardData/CardDataGetter';
import type { INameList } from '../../utils/cardData/CardDataInterfaces';
import { NameType } from '../../utils/cardData/CardDataInterfaces';
import type { Deck } from '../../utils/deck/Deck';
import { ClaimCounterSystem } from '../gameSystems/ClaimCounterSystem';
import type { IGameObjectRegistrar } from './snapshot/GameStateManager';
import type { GameObjectId } from './GameObjectUtils';
import { AnimationRecorder } from './animation/AnimationRecorder';
import { buildAnimationDescriptors } from './animation/AnimationLibrary';

export class Game extends EventEmitter {
    private _debug: { pipeline: boolean };
    private _experimental: Record<string, never>;

    // #region ──── State-backed Properties ────────────────────────────────────

    public get actionPhaseActivePlayer(): Player | null {
        return this.gameObjectManager.get(this.state.actionPhaseActivePlayer);
    }

    public set actionPhaseActivePlayer(value: Player | null) {
        this.state.actionPhaseActivePlayer = value?.getObjectId();
    }

    public get allCards() {
        return this.state.allCards.map((x) => this.getFromId(x));
    }

    public get initialFirstPlayer(): Player | null {
        return this.gameObjectManager.get(this.state.initialFirstPlayer);
    }

    public set initialFirstPlayer(value: Player | null) {
        this.state.initialFirstPlayer = value?.getObjectId();
    }

    /** The player who chose who starts the game with the initiative, once setup has asked them. */
    public get initiativeChooser(): Player | null {
        return this.gameObjectManager.get(this.state.initiativeChooser);
    }

    public set initiativeChooser(value: Player | null) {
        this.state.initiativeChooser = value?.getObjectId();
    }

    public get initiativePlayer(): Player | null {
        return this.gameObjectManager.get(this.state.initiativePlayer);
    }

    public set initiativePlayer(value: Player | null) {
        this.state.initiativePlayer = value?.getObjectId();
    }

    public get isInitiativeClaimed() {
        return this.state.isInitiativeClaimed;
    }

    public set isInitiativeClaimed(value: boolean) {
        this.state.isInitiativeClaimed = value;
    }

    public get isPlanCounterClaimed() {
        this.assertFauxSuns('isPlanCounterClaimed');
        return this.state.isPlanCounterClaimed;
    }

    public set isPlanCounterClaimed(value: boolean) {
        this.assertFauxSuns('isPlanCounterClaimed');
        this.state.isPlanCounterClaimed = value;
    }

    public get isBlastCounterClaimed() {
        this.assertFauxSuns('isBlastCounterClaimed');
        return this.state.isBlastCounterClaimed;
    }

    public set isBlastCounterClaimed(value: boolean) {
        this.assertFauxSuns('isBlastCounterClaimed');
        this.state.isBlastCounterClaimed = value;
    }

    public get planCounterClaimedByPlayer(): Player | null {
        this.assertFauxSuns('planCounterClaimedByPlayer');
        return this.gameObjectManager.get(this.state.planCounterClaimedByPlayer);
    }

    public set planCounterClaimedByPlayer(value: Player | null) {
        this.assertFauxSuns('planCounterClaimedByPlayer');
        this.state.planCounterClaimedByPlayer = value?.getObjectId();
    }

    public get blastCounterClaimedByPlayer(): Player | null {
        this.assertFauxSuns('blastCounterClaimedByPlayer');
        return this.gameObjectManager.get(this.state.blastCounterClaimedByPlayer);
    }

    public set blastCounterClaimedByPlayer(value: Player | null) {
        this.assertFauxSuns('blastCounterClaimedByPlayer');
        this.state.blastCounterClaimedByPlayer = value?.getObjectId();
    }

    /** Throws if this game isn't running the Faux Suns format. Guards state that's only meaningful there. */
    private assertFauxSuns(propertyName: string): void {
        Contract.assertTrue(this.format === SwuGameFormat.FauxSuns, `${propertyName} is only valid in the FauxSuns format, but this game's format is ${this.format}`);
    }

    /**
     * Whether at least one claim counter (Initiative/Plan/Blast) can still be claimed this round, per rule
     * 12.6.1.A: a player may pass only if no counter is available or they already took one. Claiming a
     * counter immediately ends that player's turn for the phase, so each player can claim at most one
     * counter per round — meaning at most `min(3, player count)` of the three counters can ever be claimed
     * in a single round, regardless of how many total counters exist. Always false outside FauxSuns.
     */
    public hasUnclaimedClaimableCounter(): boolean {
        if (this.format !== SwuGameFormat.FauxSuns) {
            return false;
        }

        const claimedCount = [this.isInitiativeClaimed, this.isPlanCounterClaimed, this.isBlastCounterClaimed]
            .filter(Boolean).length;
        const maxClaimableCounters = Math.min(3, this.getPlayers().length);
        return claimedCount < maxClaimableCounters;
    }

    public get roundNumber() {
        return this.state.roundNumber;
    }

    public set roundNumber(value: number) {
        Contract.assertNonNegative(value, 'Round number must be non-negative: ' + value);
        this.state.roundNumber = value;
    }

    public get actionNumber() {
        return this.state.actionNumber;
    }

    public set actionNumber(value: number) {
        Contract.assertNonNegative(value, 'Action number must be non-negative: ' + value);
        this.state.actionNumber = value;
    }

    public get winnerNames(): readonly string[] {
        return this.state.winnerNames;
    }

    /** Whether the lobby is done with this game (see {@link dispose}). */
    public get isDisposed(): boolean {
        return this._disposed;
    }

    public get isEnded(): boolean {
        return this.state.winnerNames.length > 0;
    }

    public get currentPhase() {
        return this.state.currentPhase;
    }

    public set currentPhase(value: PhaseName | null) {
        this.state.currentPhase = value;
    }

    public get lastEventId() {
        return this.state.lastGameEventId;
    }

    public get prevActionPhasePlayerPassed(): boolean | null {
        return this.state.prevActionPhasePlayerPassed;
    }

    public set prevActionPhasePlayerPassed(value: boolean | null) {
        this.state.prevActionPhasePlayerPassed = value;
    }

    // #endregion

    // #region ──── Currently-resolving Properties ─────────────────────────────

    public get currentAbilityResolver() {
        return this.currentlyResolving.abilityResolver;
    }

    public set currentAbilityResolver(value: AbilityResolver | null) {
        this.currentlyResolving.abilityResolver = value;
    }

    public get currentActionWindow() {
        return this.currentlyResolving.actionWindow;
    }

    public set currentActionWindow(value: any) {
        this.currentlyResolving.actionWindow = value;
    }

    public get currentAttack() {
        return this.currentlyResolving.attack;
    }

    public set currentAttack(value: any) {
        this.currentlyResolving.attack = value;
    }

    public get currentEventWindow() {
        return this.currentlyResolving.eventWindow;
    }

    public set currentEventWindow(value: EventWindow | null) {
        this.currentlyResolving.eventWindow = value;
    }

    // #endregion

    // #region ──── Other Getters ──────────────────────────────────────────────

    public get isDebugPipeline() {
        return this._debug.pipeline;
    }

    public get snapshotManager(): SnapshotManager {
        return this._snapshotManager;
    }

    public get isUndoEnabled() {
        return this.snapshotManager.undoMode !== UndoMode.Disabled;
    }

    /**
     * True once the game has ended by a concession, a player leaving or a player running out of time, after which it can
     * no longer be rolled back. Only a game ended by the game rules (a base being defeated) can be undone past its end,
     * and only until {@link blockUndoPastEnd} rules it out.
     */
    public get isUndoBlockedByGameEnd(): boolean {
        // gameEndReason is not part of the game state, so it is only trusted while the game is still over
        return this.isEnded && (
            this.undoPastEndBlocked ||
            this.gameEndReason === GameEndReason.Concede ||
            this.gameEndReason === GameEndReason.PlayerLeft ||
            this.gameEndReason === GameEndReason.Timeout
        );
    }

    /**
     * Keeps a game that has ended from being undone past its end, however it ended, once something final has followed from
     * the end (a best-of-three set conceded after it).
     */
    public blockUndoPastEnd(): void {
        Contract.assertTrue(this.isEnded, 'Cannot block undoing past the end of a game that has not ended');
        this.undoPastEndBlocked = true;
    }

    public get gameObjectManager(): IGameObjectRegistrar {
        return this._snapshotManager.gameObjectManager;
    }

    /** Serves card properties, resolving reads against last known information where appropriate. */
    public get lkiRegistry(): LkiRegistry {
        return this._lkiRegistry;
    }

    /** Engine-facing card state accessor. Card implementations receive the narrower facade. */
    public get cardStates(): ICardStateInternal {
        return this._cardStateGetter;
    }

    public get randomGenerator(): IRandomness {
        return this._randomGenerator;
    }

    public get lobbyId() {
        return this._router.id;
    }

    public get gameStepsSinceLastUndo() {
        return this.snapshotManager.gameStepsSinceLastUndo;
    }

    public get serializationFailure() {
        return this._serializationFailure;
    }

    public get messages() {
        return this.gameChat.messages;
    }

    public get actions() {
        return GameSystems;
    }

    // #endregion

    // #region ──── Instance Fields ────────────────────────────────────────────

    private readonly _snapshotManager: SnapshotManager;
    private readonly _randomGenerator: IRandomness;
    private readonly _router: Lobby;
    private readonly _lkiRegistry: LkiRegistry;
    private readonly _cardStateGetter: CardStateGetter;

    public ongoingEffectEngine: OngoingEffectEngine;
    public abilityHelper: IAbilityHelper;
    public playersById: Record<string, Player>;
    public gameChat: GameChat;

    /** Where each player and spectator stands in the game log (see {@link startMessageLogAt}). */
    private readonly messageLogPositions: MessageLogPositions;

    public readonly animations: AnimationRecorder;
    public pipeline: GamePipeline;
    public id: string;
    private freeUndoLimit: UndoLimit;
    public owner: string;
    public started: boolean;
    public statsUpdated: boolean;
    public playStarted: boolean;
    public createdAt: Date;
    public preUndoStateForError: { gameState: ISerializedGameState; settings: IGetSnapshotSettings } | null;
    public undoConfirmationOpen: boolean;

    /** Decides how a player can recover when they can no longer pay a cost (see `CostPaymentRecovery`) */
    public costPaymentRecoveryPolicy: ICostPaymentRecoveryPolicy = defaultCostPaymentRecoveryPolicy;

    /**
     * Number of cost payment recovery rollbacks used by each player, keyed by player id and the snapshot id of the action rolled back to.
     * Intentionally not part of the game state, since it must survive the rollbacks it counts.
     */
    private readonly costPaymentRecoveryRollbackCounts = new Map<string, number>();

    /**
     * Set while rolling back for cost payment recovery, so that the rebuilt action window resumes the active player's action timer
     * instead of restarting it. Not part of the game state, since it must survive the rollback.
     */
    private _resumeActionTimerAfterRollback = false;
    private _disposed = false;

    private static readonly MaxRecordedErrors = 5;

    /**
     * Errors reported during this game, oldest first, capped at `MaxRecordedErrors`.
     * Intentionally not part of the game state, so that rolling back can't erase them.
     */
    private readonly recordedErrors: IGameErrorRecord[] = [];
    private readonly recordedErrorObjects = new WeakSet<Error>();
    private recordedErrorCount = 0;
    private _serializationFailure: boolean;
    private _lastAttackId: number;
    public playerHasBeenPrompted: Map<string, boolean>;

    /** Supplies timers and the clock. Callbacks scheduled through it are error-guarded. */
    public readonly scheduler: IScheduler;

    /** The player given the initiative choice, and why, or undefined when a coin flip decides who chooses. */
    public readonly presetInitiativeChooser: IInitiativeChooser | undefined;
    public readonly onBo3SetForfeit?: (losingPlayerId: string, game: Game) => void;
    public manualMode: boolean;
    public format: SwuGameFormat;
    public currentlyResolving: ICurrentlyResolving;
    public state: IGameState;
    public tokenFactories: Record<string, (player: Player, additionalProperties?: any) => ITokenCard> | null;
    public stateWatcherRegistrar: StateWatcherRegistrar;
    public cardDataGetter: CardDataGetter;
    public playableCardTitles: INameList;
    public allNonLeaderCardTitles: INameList;

    /** Title Case display name of every {@link Trait}, sorted alphabetically, for "name a trait" abilities */
    public readonly traitNames: INameList = {
        type: NameType.Trait,
        names: Object.values(Trait).map((trait) => Helpers.titleCase(trait))
            .sort(),
    };

    public readonly statsTracker: IGameStatisticsTracker;
    public clientUIProperties: IClientUIProperties;
    public spaceArena: SpaceArenaZone;
    public groundArena: GroundArenaZone;
    public allArenas: AllArenasZone;
    public startedAt?: Date;
    public finishedAt?: Date;
    public gameEndReason?: GameEndReason;

    /** Set by {@link blockUndoPastEnd}. Not part of the game state: once set, the game is never rolled back again. */
    private undoPastEndBlocked = false;
    private _actionsSinceLastUndo?: number;

    // #endregion

    public constructor(details: GameConfiguration, options: GameOptions) {
        super();

        Contract.assertNotNullLike(details);
        validateGameConfiguration(details);
        Contract.assertNotNullLike(options);
        validateGameOptions(options);

        this._snapshotManager = new SnapshotManager(this, details.undoMode);
        this._randomGenerator = new Randomness();
        this._router = options.router;
        this._lkiRegistry = new LkiRegistry();
        this._cardStateGetter = new CardStateGetter(() => this._lkiRegistry);

        this.ongoingEffectEngine = new OngoingEffectEngine(this);
        this.abilityHelper = getAbilityHelper(this);

        this.playersById = {};
        this.gameChat = new GameChat(details.pushUpdate);
        this.messageLogPositions = new MessageLogPositions(
            () => this.gameChat.messages,
            // a player sees the whole log; anyone else not started by the lobby sees nothing logged before they are first sent a state
            (participantId) => (this.playersById[participantId] ? 0 : this.gameChat.messages.length)
        );
        this.animations = new AnimationRecorder(this, buildAnimationDescriptors());
        this.pipeline = new GamePipeline();
        this.id = details.id;

        this.freeUndoLimit = details.undoMode === UndoMode.Request
            ? new PerGameUndoLimit(1)
            : new UnlimitedUndoLimit();

        this.owner = details.owner;
        this.started = false;
        this.statsUpdated = false;
        this.playStarted = false;
        this.createdAt = new Date();
        this.preUndoStateForError = null;
        this.undoConfirmationOpen = false;
        this._serializationFailure = false;
        this._lastAttackId = -1;
        this.playerHasBeenPrompted = new Map();

        this.scheduler = details.scheduler;
        this.presetInitiativeChooser = details.initiativeChooser;
        this.onBo3SetForfeit = details.onBo3SetForfeit;

        // Debug flags, intended only for manual testing, and should always be false. Use the debug methods to temporarily flag these on.
        this._debug = { pipeline: false };
        // Experimental flags, intended only for manual testing. Use the enable methods to temporarily flag these on during tests.
        this._experimental = {};

        this.manualMode = false;
        this.format = details.format ?? SwuGameFormat.Premier;

        this.initializeCurrentlyResolving();

        this.state = {
            initialFirstPlayer: null,
            initiativeChooser: null,
            initiativePlayer: null,
            actionPhaseActivePlayer: null,
            roundNumber: 0,
            isInitiativeClaimed: false,
            isPlanCounterClaimed: false,
            isBlastCounterClaimed: false,
            planCounterClaimedByPlayer: null,
            blastCounterClaimedByPlayer: null,
            allCards: [],
            actionNumber: 0,
            winnerNames: [],
            lastGameEventId: 0,
            currentPhase: null,
            prevActionPhasePlayerPassed: null,
            movedCards: []
        };

        this.tokenFactories = null;
        this.stateWatcherRegistrar = new StateWatcherRegistrar(this);
        this.cardDataGetter = details.cardDataGetter;
        this.playableCardTitles = Game.filterToLegalTitles(this.cardDataGetter.playableCardTitles, details.legalCardTitles);
        this.allNonLeaderCardTitles = Game.filterToLegalTitles(this.cardDataGetter.allNonLeaderCardTitles, details.legalCardTitles);

        this.statsTracker = new GameStatisticsLogger(this);

        this.initialiseTokens(this.cardDataGetter.tokenData);

        this.clientUIProperties = {};

        this.registerGlobalRulesListeners();

        // TODO TWIN SUNS
        Contract.assertArraySize(
            details.players, 2, `Game must have exactly 2 players, received ${details.players.length}: ${details.players.map((player) => player.id).join(', ')}`
        );

        details.players.forEach((player) => {
            this.playersById[player.id] = new Player(
                player.id,
                player,
                this,
                details.useActionTimer ?? false
            );
        });

        this.spaceArena = new SpaceArenaZone(this);
        this.groundArena = new GroundArenaZone(this);
        this.allArenas = new AllArenasZone(this, this.groundArena, this.spaceArena);

        this.setMaxListeners(0);
    }

    /** Keeps only the titles legal in this game's format, preserving order. With no legal set given, all titles are kept. */
    private static filterToLegalTitles(titles: string[], legalCardTitles?: ReadonlySet<string>): INameList {
        return {
            type: NameType.CardTitle,
            names: legalCardTitles ? titles.filter((title) => legalCardTitles.has(title)) : titles,
        };
    }

    /**
     * Reports errors from the game engine back to the router, optionally halting the game if the error is severe.
     */
    public reportError(error: Error, severity: GameErrorSeverity = GameErrorSeverity.Normal): void {
        try {
            this._router.handleError(this, error, severity);
        } finally {
            // recorded after the router has handled it, so that a server error report built from the
            // history holds only the errors before this one (the report carries this one itself)
            this.recordError(error, severity);
        }
    }

    /**
     * Records an error so that bug and server error reports can show whether something already went wrong in this game.
     * Recording the same error object again (e.g. when it is rethrown after being reported) is a no-op.
     */
    public recordError(error: Error, severity: GameErrorSeverity = GameErrorSeverity.Normal): void {
        if (error != null && typeof error === 'object') {
            if (this.recordedErrorObjects.has(error)) {
                return;
            }
            this.recordedErrorObjects.add(error);
        }

        this.recordedErrorCount++;
        this.recordedErrors.push({
            timestamp: this.scheduler.currentDate().toISOString(),
            severity,
            message: error?.message ?? String(error),
            stack: error?.stack,
        });

        if (this.recordedErrors.length > Game.MaxRecordedErrors) {
            this.recordedErrors.shift();
        }
    }

    /** The most recent errors recorded in this game, oldest first */
    public getErrorHistory(): IGameErrorHistory {
        return {
            totalCount: this.recordedErrorCount,
            errors: [...this.recordedErrors],
        };
    }

    /**
     * Reports that game state serialization failed.
     * Sends an error report and cleans up the game, as the game is now in an invalid state.
     */
    public reportSerializationFailure(error: Error): never {
        // if we've already seen a serialization failure, we may be in an infinite loop while try to report it, so just throw
        if (this._serializationFailure) {
            this.recordError(error, GameErrorSeverity.SevereHaltGame);
            throw error;
        }

        this._serializationFailure = true;

        try {
            this._router.handleSerializationFailure(this, error);
        } finally {
            // recorded after the router has handled it, as in reportError, and before the lobby catches the rethrown
            // error and records it with the default severity (which is then a no-op for the same error object)
            this.recordError(error, GameErrorSeverity.SevereHaltGame);
        }

        // we won't reach here, this is just to make TS happy about the return type
        throw error;
    }

    /**
     * Adds a message to the in-game chat e.g 'Jadiel draws 1 card'
     */
    public addMessage(message: string, ...args: MsgArg[]): void {
        this.gameChat.addMessage(message, ...args);
    }

    /**
     * Adds a message to in-game chat with a graphical icon
     */
    public addAlert(type: AlertType, message: string, ...args: MsgArg[]): void {
        this.gameChat.addAlert(type, message, ...args);
    }

    public initializeCurrentlyResolving(): void {
        this.currentlyResolving = {
            abilityResolver: null,
            actionWindow: null,
            attack: null,
            eventWindow: null,
            openPrompt: null
        };
    }

    /**
     * Starts the participant's copy of the game log at entry `index`, with nothing sent yet: they are sent nothing logged
     * before it, and number the log from it, so that entry is their entry 0. A player's copy starts at 0. Anyone else's
     * starts here, or failing that at the end of the log the first time they are sent a state.
     */
    public startMessageLogAt(participantId: string, index: number): void {
        this.messageLogPositions.startAt(participantId, index);
    }

    /** The game log entries from `startIndex` up to `endIndex`, sent again on request, in the participant's numbering. */
    public getMessageRange(participantId: string, startIndex: number, endIndex: number): IParticipantMessageRange {
        return this.messageLogPositions.range(participantId, startIndex, endIndex);
    }

    /**
     * Returns gameChat log messages excluding player chat messages.
     */
    public getLogMessages(maxEntries: number = 100) {
        let filteredMessages = this.gameChat.messages.filter((messageEntry) => {
            const message = messageEntry.message;

            // Check if it's an alert message (these should be included)
            if (typeof message === 'object' && message !== null && 'alert' in message) {
                return true;
            }

            // We need this long check since the first element of message[0] can be String | String[] | object with type | []
            if (Array.isArray(message) && message.length > 0) {
                const firstElement = message[0];
                if (typeof firstElement === 'object' && firstElement && 'type' in firstElement && firstElement['type'] === 'playerChat') {
                    return false;
                }
            }
            return true;
        });

        if (maxEntries != null) {
            Contract.assertPositiveNonZero(maxEntries);
            filteredMessages = filteredMessages.slice(-maxEntries);
        }

        return filteredMessages;
    }

    /**
     * Checks whether a state viewer is a seated player rather than a spectator
     */
    public isPlayer(player: Player | AnonymousSpectator): player is Player {
        return player.constructor === Player;
    }

    /**
     * Checks whether a player is still in the game
     */
    public hasPlayerNotInactive(playerName: string): boolean {
        const player = this.playersById[playerName];
        if (!player) {
            return false;
        }

        return !player.left;
    }

    /**
     * Get all cards captured by a player's units and base
     */
    public getAllCapturedCards(player: Player) {
        const cardsCapturedByUnits = this
            .getArenaUnits({ condition: (card) => card.owner === player })
            .flatMap((card) => card.capturedUnits);

        return cardsCapturedByUnits.concat(player.base.capturedUnits);
    }

    /**
     * Get all players in the game
     */
    public getPlayers(): Player[] {
        return Object.values(this.playersById);
    }

    /**
     * Returns the Player object for a name
     */
    public getPlayerByName(playerName: string): Player {
        const player = this.getPlayers().find((player) => player.name === playerName);
        if (player) {
            return player;
        }

        throw new Error(`Player with name ${playerName} not found`);
    }

    /**
     * Returns the Player object for an id
     */
    public getPlayerById(playerId: string): Player {
        Contract.assertHasProperty(this.playersById, playerId);

        const player = this.playersById[playerId];
        Contract.assertNotNullLike(player, `Player with id ${playerId} not found`);

        return player;
    }

    /**
     * Attach the lobby user object to a player. This preserves authentication
     * information needed for end-of-game stats updates after the user may have
     * been removed from the lobby.
     */
    public attachLobbyUser(playerId: string, lobbyUser: any): void {
        const player = this.getPlayerById(playerId);
        player.setLobbyUser(lobbyUser);
    }

    /**
     * Get all players with the first player at index 0
     */
    public getPlayersInInitiativeOrder(): Player[] {
        return this.getPlayers().sort((a) => (a.hasInitiative() ? -1 : 1));
    }

    public getActivePlayer(): Player | null {
        return this.currentPhase === PhaseName.Action ? this.actionPhaseActivePlayer : this.initiativePlayer;
    }

    /**
     * Gets a player other than the one passed (usually their opponent)
     */
    public getOtherPlayer(player: Player): Player | undefined {
        return this.getPlayers().find((p) => {
            return p.name !== player.name;
        });
    }

    public registerGlobalRulesListeners(): void {
        UnitPropertiesCard.registerRulesListeners(this);
    }

    /**
     * Checks who the next legal active player for the action phase should be and updates activePlayer. If none available, sets it to null.
     */
    public rotateActivePlayer(): void {
        Contract.assertTrue(this.currentPhase === PhaseName.Action, `rotateActivePlayer can only be called during the action phase, instead called during ${this.currentPhase}`);
        if (!this.actionPhaseActivePlayer.opponent.passedActionPhase) {
            this.createEventAndOpenWindow(
                EventName.OnPassActionPhasePriority,
                null,
                { player: this.actionPhaseActivePlayer, actionWindow: this },
                TriggerHandlingMode.ResolvesTriggers,
                () => {
                    this.actionPhaseActivePlayer = this.actionPhaseActivePlayer.opponent;
                }
            );
        } else if (this.actionPhaseActivePlayer.passedActionPhase) {
            this.actionPhaseActivePlayer = null;
        }

        // by default, if the opponent has passed and the active player has not, they remain the active player and play continues
    }

    public setRandomSeed(seed: string): void {
        this._randomGenerator.reseed(seed);
    }

    public getNextAttackId(): number {
        this._lastAttackId++;
        return this._lastAttackId;
    }

    /**
     * Returns the card with matching uuid from either players 'in play' area.
     */
    public findAnyCardInPlayByUuid(cardId: string) {
        return this.getPlayers().reduce<Card | null>(
            (card, player) => {
                if (card) {
                    return card;
                }
                return player.findCardInPlayByUuid(cardId);
            },
            null
        );
    }

    /**
     * Returns the card with matching uuid from anywhere in the game
     */
    public findAnyCardInAnyList(cardId: string) {
        return this.allCards.find((card) => card.uuid === cardId);
    }

    /**
     * Returns all cards from anywhere in the game matching the passed predicate
     */
    public findAnyCardsInAnyList(predicate: (card: Card) => boolean) {
        return this.allCards.filter(predicate);
    }

    /**
     * Where the card stands in the game's list of its cards ({@link allCards}), or -1 if it is not in it. The list holds each
     * player's cards, the first player's first (their deck in the order of their decklist, then their base and leader), then
     * the tokens in the order they were made, and a card keeps its place for the rest of the game.
     */
    public getCardListPosition(card: Card): number {
        return this.state.allCards.indexOf(card.getObjectId());
    }

    /**
     * Returns all cards which match the passed predicate from either players arenas
     */
    public findAnyCardsInPlay(predicate: (card: Card) => boolean = () => true) {
        return this.allArenas.getCards({ condition: predicate });
    }

    /**
     * Returns if a card is in play (units, upgrades, base, leader) that has the passed trait
     */
    public isTraitInPlay(trait: Trait | Trait[]): boolean {
        return this.getPlayers().some((player) => player.isTraitInPlay(trait));
    }

    public getArenaCards(filter: IAllArenasZoneCardFilterProperties = {}) {
        return this.allArenas.getCards(filter);
    }

    public getArenaUnits(filter: IAllArenasSpecificTypeCardFilterProperties = {}) {
        return this.allArenas.getUnitCards(filter);
    }

    public getArenaUpgrades(filter: IAllArenasSpecificTypeCardFilterProperties = {}) {
        return this.allArenas.getUpgradeCards(filter);
    }

    public hasSomeArenaCard(filter: IAllArenasZoneCardFilterProperties = {}): boolean {
        return this.allArenas.hasSomeCard(filter);
    }

    public hasSomeArenaUnit(filter: IAllArenasSpecificTypeCardFilterProperties = {}): boolean {
        return this.allArenas.hasSomeCard({ ...filter, type: WildcardCardType.Unit });
    }

    /**
     * Return the `Zone` object corresponding to the arena type
     */
    public getArena(arenaName: ZoneName.SpaceArena | ZoneName.GroundArena | WildcardZoneName.AnyArena) {
        switch (arenaName) {
            case ZoneName.GroundArena:
                return this.groundArena;
            case ZoneName.SpaceArena:
                return this.spaceArena;
            case WildcardZoneName.AnyArena:
                return this.allArenas;
            default:
                Contract.fail(`Unknown arena enum value: ${arenaName}`);
        }
    }

    public resetForNewTimepoint(): void {
        for (const player of this.getPlayers()) {
            player.hasResolvedAbilityThisTimepoint = false;
        }
    }

    public get resumeActionTimerAfterRollback(): boolean {
        return this._resumeActionTimerAfterRollback;
    }

    /**
     * Stops what this game has scheduled (its players' action timers), for a lobby that is done with it. Nothing a disposed
     * game scheduled acts afterwards.
     */
    public dispose(): void {
        this._disposed = true;
        for (const player of this.getPlayers()) {
            player.actionTimer.stop();
        }
    }

    public onGameTimerExpired(player: Player): null {
        if (this.isEnded || this._disposed) {
            // Stale timer fired after game already ended (e.g. for a previous game in a Bo3 set).
            // Skip to avoid spurious endGame / onBo3SetForfeit side effects on the wrong game.
            return null;
        }

        // a draw if the opponent was about to time out too; read before their timer is stopped, which would drop their turn time
        const opponentTimer = player.opponent.actionTimer;
        const isDraw = ByoyomiTimer.isTimeoutDraw(opponentTimer);

        opponentTimer.stop();
        this.addAlert(AlertType.Notification, 'Game ended due to {0} timing out.', player);

        if (isDraw) {
            // Both players nearly timed out - treat as draw, don't forfeit Bo3 set
            this.endGame([player, player.opponent], GameEndReason.Timeout);
        } else {
            // Single player timeout - forfeit Bo3 set if applicable, before the game ends so that its end finds the set over
            if (this.onBo3SetForfeit) {
                this.onBo3SetForfeit(player.id, this);
            }
            this.endGame(player.opponent, GameEndReason.Timeout);
        }

        return null;
    }

    // TODO: parameter contract checks for this flow
    /**
     * This function is called from the client whenever a card is clicked
     */
    public cardClicked(sourcePlayerId: string, cardId: string): void {
        const player = this.getPlayerById(sourcePlayerId);

        if (!player) {
            return;
        }

        const card = this.findAnyCardInAnyList(cardId);

        if (!card) {
            return;
        }

        // Check to see if the current step in the pipeline is waiting for input
        this.pipeline.handleCardClicked(player, card);
    }

    /**
     * Check to see if a base (or both bases) has been destroyed
     */
    public checkWinCondition(): void {
        const losingPlayers = this.getPlayers().filter((player) => player.base.damage >= player.base.getHp() || player.base.defeated);
        if (losingPlayers.length === 1) {
            this.endGame(losingPlayers[0].opponent, GameEndReason.GameRules);
        } else if (losingPlayers.length === 2) { // draw game
            this.endGame(losingPlayers, GameEndReason.GameRules);
        }
    }

    /**
     * Display message declaring victory for one player, and record stats for the game
     */
    public endGame(winnerPlayers: Player[] | Player, reasonCode: GameEndReason): void {
        this.gameEndReason = reasonCode;

        if (this.isEnded) {
            // A winner has already been determined. This means the players have chosen to continue playing after game end. Do not trigger the game end again.
            return;
        }

        for (const player of this.getPlayers()) {
            player.actionTimer.stop();

            this.snapshotManager.setRequiresConfirmationToRollbackCurrentSnapshot(player.id);
        }

        /**
         * TODO we currently set the winner here as to send the winner via gameState.
         * TODO this will likely change when we decide on how the popup will look like separately
         * TODO from the preference popup
         */
        const winners = Helpers.asArray(winnerPlayers);
        if (winners.length > 1) {
            winners.forEach((w) => this.state.winnerNames.push(w.name));
            this.addMessage('The game ends in a draw');
        } else {
            this.state.winnerNames.push(winners[0].name);
            this.addMessage('{0} has won the game', winnerPlayers as any);
        }
        this.finishedAt = new Date();
        this._router.handleGameEnd(this);
        // TODO Tests failed since this._router doesn't exist for them we use an if statement to unblock.
        // TODO maybe later on we could have a check here if the environment test?
        if (typeof this._router.sendGameState === 'function') {
            this._router.sendGameState(this);
        } else {
            this.queueStep(new GameOverPrompt(this));
        }
    }

    /**
     * Push game state to players in response to a timer-driven state change
     * (e.g. byoyomi turn timer expired and we transitioned to the main timer).
     * No-op if the game has ended — timers should not drive updates after end-of-game,
     * which can otherwise cause stale state pushes from a prior game in a Bo3 set.
     */
    public sendTimerUpdatedGameStateToPlayers() {
        if (this.isEnded || this._disposed) {
            return;
        }
        if (typeof this._router?.sendGameState === 'function') {
            this._router.sendGameState(this);
        }
    }

    /**
     * Changes a Player variable and displays a message in chat
     */
    public changeStat(playerId: string, stat: string, value: number): void {
        const player = this.getPlayerById(playerId);
        if (!player) {
            return;
        }

        const target: any = player;

        target[stat] += value;

        if (target[stat] < 0) {
            target[stat] = 0;
        } else {
            this.addMessage('{0} sets {1} to {2} ({3})', player, stat, target[stat], (value > 0 ? '+' : '') + value);
        }
    }

    /**
     * This function is called by the client every time a player enters a chat message
     */
    public chat(playerId: string, message: string): void {
        const player = this.getPlayerById(playerId);

        if (!player) {
            return;
        }

        this.gameChat.addChatMessage(player, message);
    }

    /**
     * This is called by the client when a player clicks 'Concede'
     */
    public concede(playerId: string): void {
        const player = this.getPlayerById(playerId);

        if (!player) {
            return;
        }

        this.addMessage('{0} concedes the game', player);

        const otherPlayer = this.getOtherPlayer(player);

        if (otherPlayer) {
            this.endGame(otherPlayer, GameEndReason.Concede);
        }
    }

    public selectDeck(playerId: string, deck: Deck): void {
        const player = this.getPlayerById(playerId);
        if (player) {
            player.selectDeck(deck);
        }
    }

    /**
     * Called when a player clicks Shuffle Deck on the deck menu in the client
     */
    public shuffleDeck(playerId: string): void {
        const player = this.getPlayerById(playerId);
        if (player) {
            player.shuffleDeck();
        }
    }

    public getCurrentOpenPrompt(): UiPrompt | null | undefined {
        return this.currentlyResolving.openPrompt;
    }

    public setCurrentOpenPrompt(currentPrompt: UiPrompt | null): void {
        if (currentPrompt) {
            for (const player of this.getPlayers()) {
                if (currentPrompt.activeCondition(player)) {
                    this.playerHasBeenPrompted.set(player.id, true);
                }
            }
        }

        this.currentlyResolving.openPrompt = currentPrompt;
    }

    public resetPromptedPlayersTracking(): void {
        this.playerHasBeenPrompted.clear();
    }

    public hasBeenPrompted(player: Player): boolean {
        return !!this.playerHasBeenPrompted.get(player.id);
    }

    /**
     * Prompts a player with a multiple choice menu
     */
    public promptWithMenu(player: Player, contextObj: any, properties: any): void {
        Contract.assertNotNullLike(player);

        this.queueStep(new MenuPrompt(this, player, contextObj, properties));
    }

    /**
     * Prompts a player with a handler-based menu
     */
    public promptWithHandlerMenu(player: Player, properties: any): void {
        Contract.assertNotNullLike(player);

        if (properties.multiSelect) {
            this.queueStep(new HandlerMenuMultipleSelectionPrompt(this, player, properties));
        } else {
            this.queueStep(new HandlerMenuPrompt(this, player, properties));
        }
    }

    /**
     * Prompts a player to resolve or decline a single optional triggered ability, rendering its source
     * card as the Trigger button.
     */
    public promptWithOptionalTrigger(player: Player, properties: IOptionalTriggerPromptProperties): void {
        Contract.assertNotNullLike(player);

        this.queueStep(new OptionalTriggerPrompt(this, player, properties));
    }

    /**
     * Prompts a player to choose one of a clicked card's available actions, rendering each action as a card button.
     */
    public promptWithActionSelection(player: Player, properties: IActionSelectionPromptProperties): void {
        Contract.assertNotNullLike(player);

        this.queueStep(new ActionSelectionPrompt(this, player, properties));
    }

    /**
     * Prompts a player to choose one of a modal ability's options, rendering each option as a card button.
     */
    public promptWithModalEffectSelection(player: Player, properties: IModalEffectSelectionPromptProperties): void {
        Contract.assertNotNullLike(player);

        this.queueStep(new ModalEffectSelectionPrompt(this, player, properties));
    }

    public promptDisplayCardsWithButtons(player: Player, properties: IDisplayCardsWithButtonsPromptProperties): void {
        Contract.assertNotNullLike(player);

        this.queueStep(new DisplayCardsWithButtonsPrompt(this, player, properties));
    }

    public promptDisplayCardsForSelection(player: Player, properties: IDisplayCardsSelectProperties): void {
        Contract.assertNotNullLike(player);

        this.queueStep(new DisplayCardsForSelectionPrompt(this, player, properties));
    }

    public promptDisplayCardsBasic(player: Player, properties: IDisplayCardsBasicPromptProperties): void {
        Contract.assertNotNullLike(player);

        this.queueStep(new DisplayCardsBasicPrompt(this, player, properties));
    }

    /**
     * Prompts a player with a brief, skippable pause used to mask hidden information (e.g. when
     * an optional effect that depends on secret cards can't be performed). The wait duration and
     * skip control are driven entirely by the client so the engine remains deterministic.
     */
    public promptForPassDelay(player: Player, properties: IPassDelayPromptProperties): void {
        Contract.assertNotNullLike(player);

        this.queueStep(new PassDelayPrompt(this, player, properties));
    }

    /**
     * Prompts a player with a menu for selecting a name from a list, shown in their own language
     */
    public promptWithDropdownListMenu(player: Player, properties: IDropdownListPromptProperties): void {
        Contract.assertNotNullLike(player);

        this.queueStep(new DropdownListPrompt(this, player, properties));
    }

    /**
     * Prompts a player with a bounded number input
     */
    public promptWithNumberMenu(player: Player, properties: INumberPromptProperties): void {
        Contract.assertNotNullLike(player);

        this.queueStep(new NumberPrompt(this, player, properties));
    }

    /**
     * Prompts a player to click a card
     */
    public promptForSelect(player: Player, properties: ISelectCardPromptProperties): void {
        Contract.assertNotNullLike(player);

        this.queueStep(new SelectCardPrompt(this, player, properties));
    }

    /**
     * Prompt for distributing healing or damage among target cards.
     * Response data must be returned via {@link Game.statefulPromptResults}.
     */
    public promptDistributeAmongTargets(player: Player, properties: IDistributeAmongTargetsPromptProperties): void {
        Contract.assertNotNullLike(player);

        this.queueStep(new DistributeAmongTargetsPrompt(this, player, properties));
    }

    /**
     * This function is called by the client whenever a player clicks a button in a prompt
     */
    public menuButton(playerId: string, arg: string, uuid: string, method: string): boolean {
        const player = this.getPlayerById(playerId);

        // check to see if the current step in the pipeline is waiting for input
        return this.pipeline.handleMenuCommand(player, arg, uuid, method);
    }

    /**
     * This function is called by the client whenever a player clicks a "per card" button
     * in a prompt (e.g. Inferno Four prompt). See {@link DisplayCardsWithButtonsPrompt}.
     */
    public perCardMenuButton(playerId: string, arg: string, cardUuid: string, uuid: string, method: string): boolean {
        const player = this.getPlayerById(playerId);

        // check to see if the current step in the pipeline is waiting for input
        return this.pipeline.handlePerCardMenuCommand(player, arg, cardUuid, uuid, method);
    }

    /**
     * Gets the results of a "stateful" prompt from the frontend. This is for more
     * involved prompts such as distributing damage / healing that require the frontend
     * to gather some state and send back, instead of just individual clicks.
     */
    public statefulPromptResults(playerId: string, result: IStatefulPromptResults, uuid: string): boolean {
        const player = this.getPlayerById(playerId);

        // check to see if the current step in the pipeline is waiting for input
        return this.pipeline.handleStatefulPromptResults(player, result, uuid);
    }

    /**
     * This function is called by the client when a player clicks an action window
     * toggle in the settings menu
     */
    public togglePromptedActionWindow(playerId: string, windowName: string, toggle: boolean): void {
        const player = this.getPlayerById(playerId);
        if (!player) {
            return;
        }

        player.promptedActionWindows[windowName] = toggle;
    }

    /**
     * This function is called by the client when a player clicks an option setting
     * toggle in the settings menu
     */
    public toggleOptionSetting(playerId: string, settingName: PlayerOptionSetting, toggle: boolean): void {
        const player = this.getPlayerById(playerId);
        if (!player) {
            return;
        }

        player.optionSettings[settingName] = toggle;
    }

    public toggleManualMode(_playerName: string): void {
        // this.chatCommands.manual(playerName);
    }

    /**
     * Sets up Player objects, creates allCards, starts the game pipeline
     */
    public async initialiseAsync(): Promise<void> {
        await Promise.all(this.getPlayers().map((player) => player.initialiseAsync()));

        this.state.allCards = this.getPlayers().reduce<GameObjectId<Card>[]>(
            (cards, player) => {
                return cards.concat(player.decklist.allCards);
            },
            []
        );

        this.started = true;
        this.resolveGameState(true);
        this.initializePipelineForSetup();

        this.playStarted = true;
        this.startedAt = new Date();

        this.continue();
    }

    /**
     * Initializes the pipeline for the game setup.
     * Accepts a parameter indicating whether this operation is due to a rollback, and if so, to what point in the setup.
     */
    public initializePipelineForSetup(rollbackEntryPoint: RollbackSetupEntryPoint | null = null): void {
        let setupPhaseInitializeMode: PhaseInitializeMode;

        switch (rollbackEntryPoint) {
            case RollbackSetupEntryPoint.StartOfSetupPhase:
                setupPhaseInitializeMode = PhaseInitializeMode.RollbackToStartOfPhase;
                break;
            case RollbackSetupEntryPoint.WithinSetupPhase:
                setupPhaseInitializeMode = PhaseInitializeMode.RollbackToWithinPhase;
                break;
            case null:
                setupPhaseInitializeMode = PhaseInitializeMode.Normal;
                break;
            default:
                Contract.fail(`Unknown rollback entry point: ${rollbackEntryPoint}`);
        }

        const setupPhaseStep = [
            new SetupPhase(this, this.snapshotManager, setupPhaseInitializeMode)
        ];

        this.pipeline.initialise([
            ...setupPhaseStep,
            new SimpleStep(this, () => this.beginRound(), 'beginRound')
        ]);
    }

    /**
     * Adds each of the game's main phases to the pipeline
     */
    public beginRound(): void {
        this.roundNumber++;
        this.actionPhaseActivePlayer = this.initiativePlayer;
        this.initializePipelineForRound();
    }

    /**
     * Initializes the pipeline for a new game round.
     * Accepts a parameter indicating whether this operation is due to a rollback, and if so, to what point in the round.
     */
    public initializePipelineForRound(rollbackEntryPoint: RollbackRoundEntryPoint | null = null): void {
        const isRollback = rollbackEntryPoint != null;

        const roundStartStep: IStep[] = [];
        if (!isRollback || rollbackEntryPoint === RollbackRoundEntryPoint.StartOfActionPhase) {
            roundStartStep.push(new SimpleStep(
                this, () => this.createEventAndOpenWindow(EventName.OnBeginRound, null, {}, TriggerHandlingMode.ResolvesTriggers), 'beginRound'
            ));
        }

        const actionPhaseSteps = this.buildActionPhaseSteps(rollbackEntryPoint);
        const regroupPhaseSteps = this.buildRegroupPhaseSteps(rollbackEntryPoint);

        this.pipeline.initialise([
            ...roundStartStep,
            ...actionPhaseSteps,
            ...regroupPhaseSteps,
            new SimpleStep(this, () => this.roundEnded(), 'roundEnded'),
            new SimpleStep(this, () => this.beginRound(), 'beginRound')
        ]);
    }

    /**
     * Initializes the action phase step in the pipeline.
     */
    private buildActionPhaseSteps(rollbackEntryPoint: RollbackRoundEntryPoint | null = null): IStep[] {
        if (
            rollbackEntryPoint === RollbackRoundEntryPoint.StartOfRegroupPhase ||
            rollbackEntryPoint === RollbackRoundEntryPoint.WithinRegroupPhase ||
            rollbackEntryPoint === RollbackRoundEntryPoint.EndOfRegroupPhase
        ) {
            return [];
        }

        let actionInitializeMode: PhaseInitializeMode;
        switch (rollbackEntryPoint) {
            case RollbackRoundEntryPoint.StartOfActionPhase:
                actionInitializeMode = PhaseInitializeMode.RollbackToStartOfPhase;
                break;
            case RollbackRoundEntryPoint.WithinActionPhase:
                actionInitializeMode = PhaseInitializeMode.RollbackToWithinPhase;
                break;
            case RollbackRoundEntryPoint.EndOfActionPhase:
                actionInitializeMode = PhaseInitializeMode.RollbackToEndOfPhase;
                break;
            case null:
                actionInitializeMode = PhaseInitializeMode.Normal;
                break;
            default:
                Contract.fail(`Unknown or invalid rollback entry point for action phase: ${rollbackEntryPoint}`);
        }

        return [
            new ActionPhase(this, () => this.getNextActionNumber(), this._snapshotManager, actionInitializeMode)
        ];
    }

    /**
     * Initializes the regroup phase step in the pipeline.
     */
    private buildRegroupPhaseSteps(rollbackEntryPoint: RollbackRoundEntryPoint | null = null): IStep[] {
        let regroupInitializeMode: PhaseInitializeMode;
        switch (rollbackEntryPoint) {
            case RollbackRoundEntryPoint.StartOfRegroupPhase:
                regroupInitializeMode = PhaseInitializeMode.RollbackToStartOfPhase;
                break;
            case RollbackRoundEntryPoint.WithinRegroupPhase:
                regroupInitializeMode = PhaseInitializeMode.RollbackToWithinPhase;
                break;
            case RollbackRoundEntryPoint.EndOfRegroupPhase:
                regroupInitializeMode = PhaseInitializeMode.RollbackToEndOfPhase;
                break;
            case RollbackRoundEntryPoint.StartOfActionPhase:
            case RollbackRoundEntryPoint.WithinActionPhase:
            case RollbackRoundEntryPoint.EndOfActionPhase:
            case null:
                regroupInitializeMode = PhaseInitializeMode.Normal;
                break;
            default:
                Contract.fail(`Unknown rollback entry point for regroup phase: ${rollbackEntryPoint}`);
        }

        const additionalRegroupPhaseEffects: AdditionalPhaseEffect[] = this.getPlayers()
            .flatMap((p) => p.getOngoingEffectValues(EffectName.AdditionalPhase))
            .filter((value) => value.phase === PhaseName.Regroup);

        // If any additional regroup phases have started, we shouldn't create the main regroup phase again
        if (additionalRegroupPhaseEffects.some((effect) => effect.hasStartedPhaseThisRound(this.roundNumber))) {
            return [
                new SimpleStep(this, () => this.checkCreateAdditionalRegroupPhases(regroupInitializeMode), 'checkCreateAdditionalRegroupPhases')
            ];
        }

        return [
            new RegroupPhase(this, this._snapshotManager, regroupInitializeMode),
            // All phases except for the first should use Normal initialize mode
            new SimpleStep(this, () => this.checkCreateAdditionalRegroupPhases(PhaseInitializeMode.Normal), 'checkCreateAdditionalRegroupPhases')
        ];
    }

    /**
     * Creates additional regroup phases as needed based on ongoing effects.
     */
    private checkCreateAdditionalRegroupPhases(regroupInitializeMode: PhaseInitializeMode): void {
        const additionalRegroupPhaseEffects: AdditionalPhaseEffect[] = this.getPlayers()
            .flatMap((p) => p.getOngoingEffectValues(EffectName.AdditionalPhase))
            .filter((value) =>
                value.phase === PhaseName.Regroup &&
                // Skip if this effect has completed an additional phase this round
                // This can happen if we're rebuilding the pipeline after a rollback
                !value.hasEndedPhaseThisRound(this.roundNumber)
            );

        let usedInitializeMode = false;

        // Create additional regroup phase steps per ongoing effect
        for (const effect of additionalRegroupPhaseEffects) {
            const regroupPhase = new RegroupPhase(
                this,
                this._snapshotManager,
                usedInitializeMode  // All initialize modes after the first should be Normal
                    ? PhaseInitializeMode.Normal
                    : regroupInitializeMode,
                effect
            );

            this.pipeline.queueStep(regroupPhase);
            usedInitializeMode = true;
        }
    }

    private roundEnded(): void {
        // a game that has ended is not timed, so it gives no time back; an undo back before its end lets the grant happen
        if (!this.isEnded) {
            for (const player of this.getPlayers()) {
                player.actionTimer.grantRoundEndMainTime(this.roundNumber);
            }
        }

        this.createEventAndOpenWindow(EventName.OnRoundEnded, null, {}, TriggerHandlingMode.ResolvesTriggers);

        // at end of round, any tokens (except the Force tokens) in outsideTheGameZone are removed completely
        for (const player of this.getPlayers()) {
            for (const token of player.outsideTheGameZone.cards.filter((card) => card.isToken() && !card.isForceToken())) {
                this.removeTokenFromPlay(token as ITokenCard);
            }
        }
    }

    private getNextActionNumber(): number {
        this.actionNumber++;
        return this.actionNumber;
    }

    // TSTODO: update Blast to blast all opponents
    public claimCounter(player: Player, counterType: ClaimCounterType): void {
        new ClaimCounterSystem({ counterType }).resolve(
            player,
            this.getFrameworkContext(player),
            TriggerHandlingMode.ResolvesTriggers
        );
    }

    /**
     * Adds a step to the pipeline queue
     */
    public queueStep<TStep extends IStep>(step: TStep): TStep {
        this.pipeline.queueStep(step);
        return step;
    }

    /**
     * Creates a step which calls a handler function
     */
    public queueSimpleStep(handler: () => void, stepName: string): void {
        this.pipeline.queueStep(new SimpleStep(this, handler, stepName));
    }

    /**
     * Resolves a card ability
     */
    public resolveAbility(context: AbilityContext, ignoredRequirements: string[] = [], canCancel?: boolean, preResolvedOptional?: PreResolvedOptionalChoice): AbilityResolver {
        const resolver = new AbilityResolver(this, context, false, canCancel, null, ignoredRequirements, preResolvedOptional);
        this.queueStep(resolver);
        return resolver;
    }

    /**
     * Creates a game GameEvent, and opens a window for it.
     */
    public createEventAndOpenWindow(
        eventName: EventName,
        context: AbilityContext | null = null,
        params: Record<string, any> = {},
        triggerHandlingMode: TriggerHandlingMode = TriggerHandlingMode.PassesTriggersToParentWindow,
        handler: (event: GameEvent) => void = () => undefined
    ): GameEvent {
        const event = new GameEvent(eventName, context ?? this.getFrameworkContext(), params, handler);
        this.openEventWindow([event], triggerHandlingMode);
        return event;
    }

    /**
     * Directly emits an event to all listeners (does NOT open an event window)
     */
    public emitEvent(eventName: EventName, context: AbilityContext | null = null, params: Record<string, any> = {}): void {
        const event = new GameEvent(eventName, context ?? this.getFrameworkContext(), params);
        this.emit(event.name, event);
    }

    /**
     * Creates an EventWindow which will open windows for each kind of triggered
     * ability which can respond any passed events, and execute their handlers.
     */
    public openEventWindow(
        events: GameEvent | GameEvent[],
        triggerHandlingMode: TriggerHandlingMode = TriggerHandlingMode.PassesTriggersToParentWindow,
        subwindowEventHandlingMode: SubwindowEventHandlingMode = SubwindowEventHandlingMode.ResolvesSubwindowEvents
    ): EventWindow {
        if (!Array.isArray(events)) {
            events = [events];
        }
        return this.queueStep(new EventWindow(this, events, triggerHandlingMode, subwindowEventHandlingMode));
    }

    /**
     * Creates a "sub-window" for events which will have priority resolution and
     * be resolved immediately after the currently resolving set of events, preceding
     * the next steps of any ability being resolved.
     *
     * Typically used for defeat events.
     */
    public addSubwindowEvents(events: GameEvent | GameEvent[]): void {
        this.currentEventWindow.addSubwindowEvents(events);
    }

    public getFrameworkContext(player: Player | null = null): AbilityContext {
        return new AbilityContext({ game: this, player: player });
    }

    public reconnect(socket: any, playerName: string): void {
        const player = this.getPlayerByName(playerName);
        if (!player) {
            return;
        }

        player.id = socket.id;
        player.socket = socket;
        player.disconnected = false;

        this.addMessage('{0} has reconnected', player);
    }

    public removeCostAdjusterFromAll(costAdjuster: CostAdjuster): void {
        for (const player of this.getPlayers()) {
            player.removeCostAdjuster(costAdjuster);
        }
    }

    /** Goes through the list of cards moved during event resolution and does a uniqueness rule check for each */
    public checkUniqueRule(): void {
        const checkedCards: Card[] = [];

        for (const movedCard of this.state.movedCards.map((id) => this.getFromId(id))) {
            if (movedCard.unique && movedCard.canBeInPlay() && movedCard.isInPlay()) {
                const existingCard = checkedCards.find((otherCard) =>
                    otherCard.title === movedCard.title &&
                    otherCard.subtitle === movedCard.subtitle &&
                    otherCard.controller === movedCard.controller
                );

                if (!existingCard) {
                    checkedCards.push(movedCard);
                    movedCard.checkUnique();
                }
            }
        }
    }

    public resolveGameState(hasChanged = false, events: GameEvent[] = [], triggeredDelayedEffects: OngoingEffect<any>[] = []): void {
        // first go through and enable / disabled abilities for cards that have been moved in or out of the arena
        for (const movedCard of this.state.movedCards.map((id) => this.getFromId(id))) {
            movedCard.resolveAbilitiesForNewZone();
        }
        this.state.movedCards = [];

        if (events.length > 0) {
            // check for any delayed effects which need to fire
            this.ongoingEffectEngine.checkDelayedEffects(events, triggeredDelayedEffects);
        }

        // check for a game state change (recalculating attack stats if necessary)
        if (
            this.ongoingEffectEngine.resolveEffects(hasChanged) || hasChanged
        ) {
            this.checkWinCondition();
            // if the state has changed, check for:

            // - any defeated units
            for (const card of this.getArenaUnits()) {
                card.checkDefeatedByOngoingEffect();
            }
        }
    }

    public continue(): void {
        this.pipeline.continue(this);
    }

    /**
     * Receives data for the token cards and builds a factory method for each type
     */
    private initialiseTokens(tokenCardsData: ITokenCardsData): void {
        this.checkTokenDataProvided(TokenUpgradeName, tokenCardsData);
        this.checkTokenDataProvided(TokenUnitName, tokenCardsData);
        this.checkTokenDataProvided(TokenCardName, tokenCardsData);

        this.tokenFactories = {};

        for (const [tokenName, cardData] of Object.entries(tokenCardsData)) {
            const tokenConstructor = cards.get(cardData.id);

            Contract.assertNotNullLike(tokenConstructor, `Token card data for ${tokenName} contained unknown id '${cardData.id}'`);

            this.tokenFactories[tokenName] = (player, additionalProperties) => new tokenConstructor(player, cardData, additionalProperties);
        }
    }

    private checkTokenDataProvided(tokenTypeNames: Record<string, string>, tokenCardsData: ITokenCardsData): void {
        for (const tokenName of Object.values(tokenTypeNames)) {
            if (!(tokenName in tokenCardsData)) {
                throw new Error(`Token type '${tokenName}' was not included in token data for game initialization`);
            }
        }
    }

    /**
     * Creates a new token in an out of play zone owned by the player and
     * adds it to all relevant card lists
     */
    public generateToken(player: Player, tokenName: TokenName, additionalProperties: any = null): Card {
        const token: ITokenCard = this.tokenFactories[tokenName](player, additionalProperties);

        this.state.allCards.push(token.getObjectId());
        player.decklist.tokens.push(token.getObjectId());
        player.decklist.allCards.push(token.getObjectId());
        player.outsideTheGameZone.addCard(token);
        token.initializeZone(player.outsideTheGameZone);

        return token;
    }

    /**
     * Removes a token from all relevant card lists, including its zone
     */
    public removeTokenFromPlay(token: ITokenCard): void {
        Contract.assertEqual(token.zoneName, ZoneName.OutsideTheGame,
            `Tokens must be moved to zone ${ZoneName.OutsideTheGame} before removing from play, instead found token at ${token.zoneName}`
        );

        token.removeFromGame();
    }

    /**
     * Registers that a card has been moved to a different zone and therefore requires updating in the
     * next call to resolveGameState
     */
    public registerMovedCard(card: Card): void {
        this.state.movedCards.push(card.getObjectId());
    }

    public filterCardFromList(removeCard: Card, list: GameObjectId<Card>[]): void {
        const indexes: number[] = [];

        for (let i = list.length - 1; i >= 0; i--) {
            const cardId = list[i];
            if (cardId === removeCard.uuid) {
                indexes.push(i);
            }
        }

        for (const index of indexes) {
            list.splice(index, 1);
        }
    }

    public getFromId<T extends GameObjectBase>(gameObjectId: GameObjectId<T>): T | null {
        return this.gameObjectManager.get(gameObjectId);
    }

    /**
     * @deprecated Avoid using this outside of advanced scenarios. This cannot enforce type safety unlike `getFromId` and may result in runtime errors if used incorrectly.
     */
    public getFromUuidUnsafe<T extends GameObjectBase>(uuid: GameObjectId): T | null {
        return this.gameObjectManager.getUnsafe(uuid);
    }

    public getNextGameEventId(): number {
        this.state.lastGameEventId += 1;
        return this.state.lastGameEventId;
    }

    /**
     * The cards now revealed in their controller's resources to be played using Plot off a leader deploy, each with
     * where it stands. Read from the trigger windows now open, so there is nothing to clear when one finishes or is undone.
     */
    public getPlotRevealStatuses(): Map<Card, PlotRevealStatus> {
        const statuses = new Map<Card, PlotRevealStatus>();

        for (const step of this.pipeline.allSteps()) {
            if (step instanceof TriggeredAbilityWindow) {
                step.plotRevealStatuses.forEach((status, card) => statuses.set(card, status));
            }
        }

        return statuses;
    }

    /**
     * Returns the serialized game state for a specific player/spectator.
     * Sends each player/spectator the game log entries they have not been sent yet, in their own numbering of the log
     * (see {@link startMessageLogAt}).
     */
    public getState(notInactivePlayerId: string) {
        const messages = this.messageLogPositions.unsentFor(notInactivePlayerId);
        try {
            const activePlayer = this.playersById[notInactivePlayerId] || new AnonymousSpectator();

            if (this._serializationFailure) {
                return {
                    newMessages: [`A severe server error has occurred and made this game unplayable. This incident has been reported to the dev team. Please feel free to reach out in the Karabast discord to provide additional details so we can resolve this faster (game id ${this.id}).`],
                    messageOffset: messages.messageOffset,
                    totalMessages: messages.messageOffset + 1,
                    playerUpdate: activePlayer.name,
                    id: this.id,
                    owner: this.owner,
                    players: {},
                    phase: this.currentPhase,
                    initiativeClaimed: this.isInitiativeClaimed,
                    clientUIProperties: {},
                    spectators: {},
                    winners: [],
                    ongoingEffects: [],
                };
            }

            const playerState: Record<string, any> = {};
            if (this.started) {
                for (const player of this.getPlayers()) {
                    playerState[player.id] = player.getStateSummary(activePlayer);
                }

                const ongoingEffects = this.ongoingEffectEngine.summarizeOngoingEffectsForState(this.isPlayer(activePlayer) ? activePlayer : null);

                const gameState = {
                    playerUpdate: activePlayer.name,
                    id: this.id,
                    manualMode: this.manualMode,
                    owner: this.owner,
                    players: playerState,
                    phase: this.currentPhase,
                    newMessages: messages.newMessages,
                    messageOffset: messages.messageOffset,
                    totalMessages: messages.totalMessages,
                    initiativeClaimed: this.isInitiativeClaimed,
                    clientUIProperties: this.clientUIProperties,
                    // the engine does not track spectators (the Lobby does), but the client still tests membership in this field
                    spectators: [],
                    started: this.started,
                    format: this.format,
                    winners: this.winnerNames,
                    undoEnabled: this.isUndoEnabled,
                    ongoingEffects,
                    ...this.animations.readFor(notInactivePlayerId, this.isPlayer(activePlayer) ? activePlayer : null),
                };

                this.messageLogPositions.markSent(notInactivePlayerId, messages);

                // Convert nulls to undefined so JSON.stringify strips them (reduces payload size)
                Helpers.convertNullToUndefinedRecursiveInPlace(gameState);
                return gameState;
            }
            return {};
        } catch (e) {
            this.reportSerializationFailure(e);
        }
    }

    /**
     * Turns request mode on or off for a game that has not started: the engine's test harness builds its game before a
     * spec's setup says which mode it wants (`enableConfirmationToUndo`). A game on the server takes its mode from its
     * lobby when it is built (a scripted game's setup does not pass the option on), and the lobby refuses a change while
     * it has a game.
     */
    public setUndoConfirmationRequired(enabled: boolean): void {
        if (
            enabled && this.snapshotManager.undoMode === UndoMode.Request ||
            !enabled && this.snapshotManager.undoMode !== UndoMode.Request
        ) {
            return;
        }

        this.snapshotManager.setUndoConfirmationRequired(enabled);
        this.freeUndoLimit = enabled
            ? new PerGameUndoLimit(1)
            : new UnlimitedUndoLimit();
    }

    public countAvailableActionSnapshots(playerId: string): number {
        Contract.assertNotNullLike(playerId);
        return this.snapshotManager.countAvailableActionSnapshots(playerId);
    }

    public countAvailableManualSnapshots(playerId: string): number {
        Contract.assertNotNullLike(playerId);
        return this.snapshotManager.countAvailableManualSnapshots(playerId);
    }

    public countAvailablePhaseSnapshots(phaseName: PhaseName.Action | PhaseName.Regroup): number {
        Contract.assertNotNullLike(phaseName);
        return this.snapshotManager.countAvailablePhaseSnapshots(phaseName);
    }

    public hasAvailableQuickSnapshot(playerId: string): QuickUndoAvailableState {
        Contract.assertNotNullLike(playerId);

        if (this.undoConfirmationOpen) {
            return QuickUndoAvailableState.WaitingForConfirmation;
        }

        const player = this.getPlayerById(playerId);

        if (!this.snapshotManager.hasAvailableQuickSnapshot(playerId)) {
            return QuickUndoAvailableState.NoSnapshotAvailable;
        }

        const settings: IGetSnapshotSettings = { type: SnapshotType.Quick, playerId };
        return this.availableUndoAsAllowed(player, settings, this.snapshotManager.getRollbackInformation(settings));
    }

    /**
     * What an undo to the start of the latest `phaseName` phase ("Advanced Undo") would do now for player `playerId`, in
     * the quick undo's terms: the same rules `rollbackToSnapshot` applies to it.
     */
    public availablePhaseUndo(playerId: string, phaseName: PhaseName.Action | PhaseName.Regroup): QuickUndoAvailableState {
        Contract.assertNotNullLike(playerId);

        if (this.undoConfirmationOpen) {
            return QuickUndoAvailableState.WaitingForConfirmation;
        }

        const settings: IGetSnapshotSettings = { type: SnapshotType.Phase, phaseName };
        const rollbackInformation = this.snapshotManager.getRollbackInformation(settings);
        if (rollbackInformation.snapshot == null) {
            return QuickUndoAvailableState.NoSnapshotAvailable;
        }

        return this.availableUndoAsAllowed(this.getPlayerById(playerId), settings, rollbackInformation);
    }

    /** For an undo with something to undo and no request open: free, a request, or refused because the player's requests are blocked. */
    private availableUndoAsAllowed(player: Player, settings: IGetSnapshotSettings, rollbackInformation: ICanRollBackResult): QuickUndoAvailableState {
        if (this.rollbackRequiresApproval(player.id, settings, rollbackInformation)) {
            return player.undoRequestsBlocked ? QuickUndoAvailableState.UndoRequestsBlocked : QuickUndoAvailableState.RequestUndoAvailable;
        }

        return QuickUndoAvailableState.FreeUndoAvailable;
    }

    /**
     * Whether an undo needs the opponent's approval: when the engine says so (`confirmationRequiredForRollback`), and in
     * request mode for an undo to the start of a phase, which also takes back the opponent's actions in it.
     */
    private rollbackRequiresApproval(playerId: string, settings: IGetSnapshotSettings, rollbackInformation: ICanRollBackResult): boolean {
        return this.snapshotManager.undoMode === UndoMode.Request && settings.type === SnapshotType.Phase ||
          this.confirmationRequiredForRollback(playerId, rollbackInformation);
    }

    /**
     * Takes a manual snapshot of the current game state for the given player
     */
    public takeManualSnapshot(player: Player): number {
        if (this.isUndoEnabled) {
            Contract.assertHasProperty(player, 'id', 'Player must have an id to take a manual snapshot');
            return this._snapshotManager.takeSnapshot({ type: SnapshotType.Manual, playerId: player.id });
        }

        return -1;
    }

    /**
     * Attempts to restore the designated snapshot for the player `playerId`, or asks their opponent to allow it
     */
    public rollbackToSnapshot(playerId: string, settings: IGetSnapshotSettings): UndoOutcome {
        if (!this.isUndoEnabled || this.isUndoBlockedByGameEnd) {
            return UndoOutcome.Refused;
        }

        // one undo request at a time: while one is open, neither player's undo is accepted until it is answered
        if (this.undoConfirmationOpen) {
            return UndoOutcome.Refused;
        }

        const player = this.getPlayerById(playerId);

        const rollbackInformation = this.snapshotManager.getRollbackInformation(settings);

        // with nothing to undo, the opponent is not asked to allow it
        if (rollbackInformation.snapshot == null) {
            return UndoOutcome.Refused;
        }

        let message: string;
        switch (settings.type) {
            case SnapshotType.Manual:
                message = 'a previous bookmark';
                break;
            case SnapshotType.Phase:
                // the round of the phase the undo goes back to, which may be an earlier one than the game is in
                message = `the start of the ${settings.phaseName} phase (round ${rollbackInformation.snapshot.roundNumber})`;
                break;
            case SnapshotType.Quick:
                message = `their ${rollbackInformation.isSameTimepoint ? 'current' : 'previous'} action`;
                break;
            case SnapshotType.Action:
                message = 'their previous action';
                break;
            default:
                // @ts-expect-error this is here in case we add a new value for SnapshotType
                Contract.fail(`Unknown snapshot type: ${settings.type}`);
        }

        const rollbackHandler = this._snapshotManager.buildRollbackHandler(settings);

        const performRollback = () => {
            // an undo request can still be open when the game ends, and be allowed afterwards
            if (this.isUndoBlockedByGameEnd) {
                this.addAlert(AlertType.Notification, 'The game has ended, so the undo request can no longer be allowed');
                return false;
            }

            const result = this.rollbackToSnapshotInternal(settings, rollbackHandler);

            if (!result) {
                return false;
            }

            this.addAlert(AlertType.Notification, '{0} has rolled back to {1}', player, message);
            return true;
        };

        if (this.rollbackRequiresApproval(playerId, settings, rollbackInformation)) {
            if (player.undoRequestsBlocked) {
                return UndoOutcome.Refused;
            }

            let undoTypePromptMessage = message;
            if (settings.type !== SnapshotType.Quick && settings.type !== SnapshotType.Action) {
                undoTypePromptMessage = `to ${message}`;
            }
            this.addAlert(AlertType.Notification, '{0} has requested to undo', player);
            this.queueStep(new UndoConfirmationPrompt(this, player.opponent, undoTypePromptMessage, performRollback));

            return UndoOutcome.Requested;
        }

        // the game has not ended (checked above), so a rollback that does not happen here has failed
        if (!performRollback()) {
            return UndoOutcome.Failed;
        }

        this.freeUndoLimit.incrementUses(playerId);
        return UndoOutcome.RolledBack;
    }

    private confirmationRequiredForRollback(playerId: string, rollbackInformation: ICanRollBackResult): boolean {
        if (this.snapshotManager.undoMode !== UndoMode.Request) {
            return false;
        }

        if (rollbackInformation.requiresConfirmation || this.freeUndoLimit.hasReachedLimit(playerId)) {
            return true;
        }

        const player = this.getPlayerById(playerId);

        // the opponent has been shown a choice the player made in the open prompt, which rolling back would undo
        if (this.getCurrentOpenPrompt()?.hasShownChoiceToOpponent(player)) {
            return true;
        }

        // check if opponent has revealed information on their turn
        const opponent = player.opponent;

        // if it's the undoing player's action, no risk of revealed information
        if (this.currentPhase === PhaseName.Action && this.actionPhaseActivePlayer === player) {
            return false;
        }

        return !!opponent.hasResolvedAbilityThisTimepoint;
    }

    /**
     * Prompts `player`, who can no longer pay a cost for `context`, to either undo to the start of the current action or abandon
     * the payment, as allowed by {@link costPaymentRecoveryPolicy}. See `CostPaymentRecovery`.
     */
    public queueCostPaymentRecovery(player: Player, context: AbilityContext, reason: string): void {
        const request = this.buildCostPaymentRecoveryRequest(player, context);
        const rollbackSettings = this.getCostPaymentRecoveryRollbackSettings();

        const rollbackNeedsApproval = rollbackSettings != null &&
          this.costPaymentRecoveryPolicy.rollbackRequiresApproval(request) &&
          this.confirmationRequiredForRollback(player.id, this.snapshotManager.getRollbackInformation(rollbackSettings));

        const rollbackAvailable = rollbackSettings != null &&
          this.costPaymentRecoveryPolicy.allowRollback(request) &&
          !(rollbackNeedsApproval && player.undoRequestsBlocked);

        // there must always be a way forward, so abandoning is allowed whenever undoing is not
        const abandonAvailable = !rollbackAvailable || this.costPaymentRecoveryPolicy.allowAbandon(request, rollbackAvailable);

        this.addMessage('{0} is no longer able to pay the cost for {1} ({2})', player, context.source, reason);

        const choices: string[] = [];
        const handlers: (() => void)[] = [];

        if (rollbackAvailable) {
            choices.push(rollbackNeedsApproval ? 'Request undo' : 'Undo');
            handlers.push(() => this.rollbackForCostPaymentRecovery(player, context));
        }

        // if the player doesn't undo, the payment is abandoned by the ability resolver once this prompt completes
        if (abandonAvailable) {
            choices.push('Abandon');
            handlers.push(() => undefined);
        }

        this.promptWithHandlerMenu(player, {
            activePromptTitle: `You can no longer pay the cost for ${context.source.title}`,
            waitingPromptTitle: 'Waiting for opponent to recover from being unable to pay a cost',
            choices,
            handlers
        });
    }

    private rollbackForCostPaymentRecovery(player: Player, context: AbilityContext): void {
        // the game can end while the prompt is open, e.g. by the player running out of time on it
        if (this.isUndoBlockedByGameEnd) {
            return;
        }

        const settings = this.getCostPaymentRecoveryRollbackSettings();
        Contract.assertNotNullLike(settings, 'Expected a snapshot for the start of the current action to be available for cost payment recovery');

        const request = this.buildCostPaymentRecoveryRequest(player, context);
        if (this.costPaymentRecoveryPolicy.rollbackRequiresApproval(request)) {
            this.rollbackToSnapshot(player.id, settings);
            return;
        }

        const countKey = this.getCostPaymentRecoveryCountKey(player);

        // the player's action timer continues from where it was, so that the free undo doesn't also give them more time
        player.actionTimer.pause();
        this._resumeActionTimerAfterRollback = true;

        let rolledBack: boolean;
        try {
            rolledBack = this.rollbackToSnapshotInternal(settings, this._snapshotManager.buildRollbackHandler(settings));
        } finally {
            this._resumeActionTimerAfterRollback = false;
        }

        if (rolledBack) {
            this.costPaymentRecoveryRollbackCounts.set(countKey, request.previousRecoveryRollbacks + 1);
            this.addAlert(AlertType.Notification, '{0} could not pay the cost for {1} and rolled back to the start of the action', player, context.source);
        }
    }

    private buildCostPaymentRecoveryRequest(player: Player, context: AbilityContext): ICostPaymentRecoveryRequest {
        const settings = this.getCostPaymentRecoveryRollbackSettings();

        return {
            player,
            context,
            previousRecoveryRollbacks: this.costPaymentRecoveryRollbackCounts.get(this.getCostPaymentRecoveryCountKey(player)) ?? 0,
            informationRevealedSinceRollbackPoint: settings == null || this.snapshotManager.getRollbackInformation(settings).requiresConfirmation
        };
    }

    /** Returns the settings for rolling back to the start of the current action, or null if there is no snapshot for it */
    private getCostPaymentRecoveryRollbackSettings(): IGetSnapshotSettings | null {
        if (!this.isUndoEnabled || this.isUndoBlockedByGameEnd || this.currentPhase !== PhaseName.Action || this.actionPhaseActivePlayer == null) {
            return null;
        }

        const settings: IGetSnapshotSettings = { type: SnapshotType.Action, playerId: this.actionPhaseActivePlayer.id };

        // only roll back as far as the start of the current action
        if (!this.snapshotManager.getRollbackInformation(settings).isSameTimepoint) {
            return null;
        }

        return settings;
    }

    private getCostPaymentRecoveryCountKey(player: Player): string {
        return `${player.id}:${this.snapshotManager.currentSnapshotId}`;
    }

    private rollbackToSnapshotInternal(settings: IGetSnapshotSettings, rollbackHandler: (() => any) | null = null): boolean {
        if (!this.isUndoEnabled) {
            return false;
        }

        const start = process.hrtime.bigint();

        let rollbackResult: any;
        try {
            this.preUndoStateForError = { gameState: this.captureGameState('any'), settings };

            rollbackResult = rollbackHandler ? rollbackHandler() : this._snapshotManager.rollbackTo(settings);

            if (!rollbackResult.success) {
                return false;
            }

            this._actionsSinceLastUndo = 0;

            this.postRollbackOperations(rollbackResult.entryPoint);

            if (rollbackResult.rolledPastGameEnd) {
                // the game goes on, to finish when it next ends
                this.finishedAt = undefined;
                this._router.handleUndoGameEnd();
            }

            const end = process.hrtime.bigint();
            const durationMs = Number(end - start) / 1_000_000;
            if (process.env.NODE_ENV !== 'test') {
                logger.info('Rollback operation completed', {
                    lobbyId: this.lobbyId,
                    gameId: this.id,
                    rollbackType: settings.type,
                    durationMs
                });
            }

            return rollbackResult.success;
        } catch (error) {
            if (process.env.NODE_ENV !== 'test') {
                this.reportSevereRollbackFailure(error as Error);
            }

            throw error;
        } finally {
            this.preUndoStateForError = null;
        }
    }

    public reportSevereRollbackFailure(error: Error): void {
        if (process.env.NODE_ENV === 'test') {
            throw error;
        }

        logger.error('Rollback failed', {
            lobbyId: this.lobbyId,
            gameId: this.id,
            rollbackSettings: this.preUndoStateForError?.settings,
            preUndoState: this.preUndoStateForError?.gameState,
            error: { message: error.message, stack: error.stack }
        });
        this.reportError(error, GameErrorSeverity.SevereHaltGame);
    }

    public postRollbackOperations(entryPoint: IRollbackSetupEntryPoint | IRollbackRoundEntryPoint): void {
        this.pipeline.clearSteps();
        this.initializeCurrentlyResolving();
        if (entryPoint.type === RollbackEntryPointType.Setup) {
            this.initializePipelineForSetup(entryPoint.entryPoint);
        } else if (entryPoint.type === RollbackEntryPointType.Round) {
            this.initializePipelineForRound(entryPoint.entryPoint);
        }
        this.pipeline.continue(this);
    }

    // TODO: Make a debug object type.
    /**
     * Should only be used for manual testing inside of unit tests, *never* committing any usage into main.
     */
    public debug(settings: { pipeline: boolean }, fcn: () => void): void {
        const currDebug = this._debug;
        if (Helpers.isDevelopment()) {
            this._debug = settings;
        }
        try {
            fcn();
        } finally {
            this._debug = currDebug;
        }
    }

    /**
     * Should only be used for manual testing inside of unit tests, *never* committing any usage into main.
     */
    public debugPipeline(fcn: () => void): void {
        this._debug.pipeline = Helpers.isDevelopment();
        try {
            fcn();
        } finally {
            this._debug.pipeline = false;
        }
    }

    /**
     * Captures the current game state for a bug report
     */
    public captureGameState(reportingPlayer: string): ISerializedGameState {
        if (!this) {
            return {
                error: 'game not found'
            };
        }
        const players = this.getPlayers();
        if (players.length !== 2) {
            return {
                error: `invalid number of players: ${players.length}`
            };
        }
        let player1: Player;
        let player2: Player;

        switch (reportingPlayer) {
            case players[0].id:
                player1 = players[0];
                player2 = players[1];
                break;
            case players[1].id:
                player1 = players[1];
                player2 = players[0];
                break;
            case 'any':
                player1 = players[0];
                player2 = players[1];
                break;
            default:
                Contract.fail(`Reporting player ${reportingPlayer} is not a player in this game`);
        }

        return {
            phase: this.currentPhase,
            player1: Helpers.safeSerialize(this, () => player1.capturePlayerState('player1'), null),
            player2: Helpers.safeSerialize(this, () => player2.capturePlayerState('player2'), null),
        };
    }
}

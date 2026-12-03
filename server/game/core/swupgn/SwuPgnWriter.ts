import type { Board, SwuPgnFile, SwuRecord } from '@swupgn/format';
import { apply, cloneBoard, emptyBoard, serialize } from '@swupgn/format';
import type { View } from '@swupgn/format/writer';
import { redact } from '@swupgn/format/writer';
import { SWUPGN_PROJECTION_CHECK } from '../../../env';
import { logger } from '../../../logger';
import type { ILookMoveDeckCardsViewed } from '../../gameSystems/LookMoveDeckCardsTopOrBottomSystem';
import type { AbilityContext } from '../ability/AbilityContext';
import type { Card } from '../card/Card';
import type { GameEndReason, ZoneName } from '../Constants';
import { EventName } from '../Constants';
import type { GameEvent } from '../event/GameEvent';
import type { Game } from '../Game';
import type { UiPrompt } from '../gameSteps/prompts/UiPrompt';
import type { Player } from '../Player';
import type { LookFilter } from './AudienceTracker';
import { AudienceTracker } from './AudienceTracker';
import { BlockQueue } from './BlockQueue';
import { BlockRecorder } from './BlockRecorder';
import { BoardProjector } from './BoardProjector';
import { diffBoards, sameValue } from './diffBoards';
import { buildFullFile } from './FileAssembler';
import type { ISwuPgnWriterHooks, SwuPgnChoice } from './ISwuPgnWriterHooks';
import { SwuPgnEvents } from './SwuPgnEvents';
import { SwuPgnWriterState } from './SwuPgnWriterState';
import { countSwuPgnWriterStats, swuPgnWriterStats } from './SwuPgnWriterStats';

/**
 * When the writer projects (W-37). `'decision'`, the default, projects at decision points only: an entity, reveal or
 * effect that begins and ends inside one step group is not written, which a writer that writes no blocks may do.
 * `'flush'` also projects at the flush points (a draw, a token created, a reveal, a look), for a writer that writes
 * blocks naming such entities; `'event'` (after every event window, the upper bound) exists for the CPU benchmark.
 * `'blocks'` is `'flush'` that also writes the blocks of SPEC §13, and projects after every event window that made
 * one. `'off'` builds no writer.
 */
export type SwuPgnWriterMode = 'off' | 'decision' | 'flush' | 'event' | 'blocks';

/** Which file `fileFor` writes: the `full` file, a seat's `perspective` file, or the `public` file. */
export type SwuPgnFileView = 'full' | View;

/** Every look ends: the look or search is over, or its deck was shuffled (W-24). */
const allLooks: LookFilter = () => true;

/**
 * Events after which a mid-resolution board must be written: something appeared, or a hidden card was seen (W-37),
 * each with the looks that end at that flush (null: none).
 * OnLookMoveDeckCardsTopOrBottom is not listed: that system raises no GameEvent, so it has no `:postResolve`; its
 * flush point is the writer-only `SwuPgnEvents.DeckCardsViewed` emit, which ends no look.
 */
const flushEvents: ReadonlyMap<EventName, LookFilter | null> = new Map([
    [EventName.OnCardsDrawn, null],
    [EventName.OnTokensCreated, null],
    [EventName.OnDeckShuffled, allLooks],
    [EventName.OnDeckSearch, allLooks],
    [EventName.OnLookAtCard, allLooks],
    [EventName.OnCardRevealed, null]
]);

const maxLoggedErrors = 5;

/**
 * `GameEvent`'s own fields, which never hold a card (its context, window, handlers, replacement and contingent events,
 * last-known information): event marking skips them. A field renamed here is merely no longer skipped.
 * `context.source` is marked on its own.
 */
const eventBookkeepingKeys: ReadonlySet<string> = new Set([
    'isMetaEvent', 'condition', 'order', 'isContingent', 'name', '_cardRef', '_lastKnownInformation', 'cleanupHandlers',
    '_context', 'contingentEventsGenerator', 'handler', 'replacementEventsGenerator', '_preResolutionEffect',
    'replacementEvents', 'resolutionStatus', '_window', '_replacesEvent', '_eventId'
]);

/**
 * The events that only exhaust or ready their `card`: every change to a card's ready state passes the exhausted hook
 * (`onCardExhaustedChanged`), so the card they name needs only its `exhausted` read again, not a full read.
 */
const readyStateEvents: ReadonlySet<string> = new Set([EventName.OnCardExhausted, EventName.OnCardReadied]);

function isCardValue(value: unknown): value is Card {
    return typeof value === 'object' && value !== null && typeof (value as { isCard?: unknown }).isCard === 'function' && (value as Card).isCard();
}

/**
 * Writes the SWU-PGN records of a game: at each decision point (each pause of `Game.continue()`) and at the flush
 * points it projects the board, appends `diff(previous, next)`, and at a decision point writes a `step`.
 *
 * Its undo-sensitive state lives in a `SwuPgnWriterState` game object, which a rollback restores; the records are then
 * cut back to the length that state holds and the step being decided is written again (W-42).
 */
export class SwuPgnWriter implements ISwuPgnWriterHooks {
    private readonly state: SwuPgnWriterState;
    private readonly audiences: AudienceTracker;
    private readonly projector: BoardProjector;
    private readonly _records: SwuRecord[] = [];

    /** The blocks waiting for a flush, and what queues them; null while the writer writes no blocks. */
    private blocks: BlockQueue | null = null;
    private recorder: BlockRecorder | null = null;

    /** The board the records describe, as of the last successful flush. */
    private prev: Board = emptyBoard();
    private _undos = 0;
    private _errors = 0;
    private readonly unparsedDeckEntryIds = new Set<string>();

    /** The prompt, and the players it was waiting for, at the last step: a decision point that finds both unchanged with nothing new is a no-op click. */
    private lastPrompt: UiPrompt | null | undefined = undefined;
    private lastPromptPlayers: readonly Player[] = [];

    /**
     * Checks every flush's dirty projection against the full one (`SWUPGN_PROJECTION_CHECK=1`; specs may set it). A
     * mismatch counts as a writer error, is logged once with the first differing entity, and the full board is written.
     */
    public checkProjections: boolean = SWUPGN_PROJECTION_CHECK;
    private mismatchLogged = false;
    private diffMismatchLogged = false;
    private _dirtyDiffsChecked = 0;

    /** Writers that failed to build, process-wide: each such game ran unrecorded (`Game`'s constructor catches the failure). */
    public static constructionFailures = 0;

    /**
     * The game's writer, or null when it cannot be built: a writer failure never breaks a game, so the game runs
     * unrecorded, and the failure is logged and counted in {@link constructionFailures}.
     */
    public static tryCreate(game: Game, mode: Exclude<SwuPgnWriterMode, 'off'>): SwuPgnWriter | null {
        try {
            return new SwuPgnWriter(game, mode);
        } catch (error) {
            SwuPgnWriter.constructionFailures++;
            logger.error('SWU-PGN: writer construction failed; the game is not recorded', { error, lobbyId: game.lobbyId });
            return null;
        }
    }

    public constructor(
        private readonly game: Game,
        mode: Exclude<SwuPgnWriterMode, 'off'>
    ) {
        this.state = new SwuPgnWriterState(game);
        this.audiences = new AudienceTracker(game, this.state, (card) => this.projector.markDirty(card));
        // the tracker listens first, so a flush on the same event sees the cards it widened
        this.audiences.register();
        this.projector = new BoardProjector(game, this.state, this.audiences, (what, error) => this.reportError(what, error));
        // before the engine runs the pipeline again from the restored point: what that queues is kept
        this.state.onRestored = () => {
            this.projector.invalidate();
            this.recorder?.onRestored();
        };
        if (mode === 'blocks') {
            this.enableBlocks();
        }
        // the dirty marks come from `onEventResolved`, which the event window calls before any listener runs
        this.registerFlushPoints(mode);
        if (countSwuPgnWriterStats) {
            swuPgnWriterStats.writers++;
        }
    }

    public get records(): readonly SwuRecord[] {
        return this._records;
    }

    /** Rollbacks taken so far (the `Undos` header tag). Not rollback state, on purpose. */
    public get undos(): number {
        return this._undos;
    }

    /** Failures caught so far, the writer's and its audience tracker's (the `WriterErrors` header tag). */
    public get errors(): number {
        return this._errors + this.audiences.errors;
    }

    /**
     * The board was changed outside the engine's events (the test harness sets damage, moves cards, exhausts): the
     * next projection reads every card.
     */
    public onBoardChangedOutsideEngine(): void {
        this.projector.invalidate();
    }

    /**
     * From here on the writer writes the blocks of SPEC §13, and projects at the flush points and after every event
     * window that made a block. The `'blocks'` mode calls it when the writer is built; specs of the blocks call it on a
     * writer built in another mode, before the records start (`restartBaseline`).
     */
    public enableBlocks(): void {
        if (this.blocks === null) {
            this.blocks = new BlockQueue(this.state, this.projector);
            this.recorder = new BlockRecorder(this.game, this.state, this.projector, this.blocks);
        }
        this.projectsAtFlushPoints = true;
    }

    /** Whether the writer writes blocks (the `'blocks'` mode, or `enableBlocks`). */
    public get writesBlocks(): boolean {
        return this.blocks !== null;
    }

    /** Blocks written so far, and blocks left out because a reference their kind requires named no entity (for specs and stats). */
    public get blocksWritten(): number {
        return this.blocks?.written ?? 0;
    }

    public get blocksDropped(): number {
        return this.blocks?.dropped ?? 0;
    }

    /** Flushes whose diff over the changed entities was checked against the full diff (`checkProjections`; for specs). */
    public get dirtyDiffsChecked(): number {
        return this._dirtyDiffsChecked;
    }

    /** The projector the writer flushes with (for specs: its cached and full projections). */
    public get boardProjector(): BoardProjector {
        return this.projector;
    }

    /** The board the records describe: `apply(records)` gives it. */
    /**
     * Not state, and unset in production: told the seq of each `step` right after it is written, while the game is at
     * that decision. The test harness's per-step checks (SPEC §19, "Testing a writer") read the board and the engine
     * there. A rollback writes the steps it took back again with the same seqs.
     */
    public stepObserver: ((seq: number) => void) | null = null;

    public currentBoard(): Board {
        const board = cloneBoard(this.prev);
        board.seq = this.lastStepSeq();
        return board;
    }

    /** Projects the board and appends the records that turn the previous board into it. Ends no look. Never throws. */
    public flush(): void {
        this.flushEnding(null);
    }

    /** The game paused for a decision (end of `Game.continue()`). */
    public onDecisionPoint(): void {
        this.decide(false);
    }

    /**
     * The game ended (`Game.endGame`, after the winners are set): project `g.result` and write the step, even when the
     * decision point looks unchanged or the game is still in setup, so the file ends on a step that holds the result
     * (W-11, W-40). A game that ends in setup gets step 0 here, holding the final board.
     * The reason is captured now: a later `endGame` call changes `Game.gameEndReason` but not the result.
     */
    public onGameEnded(): void {
        this.guard('game end', () => {
            // a second end of a game that already ended changes neither the result nor its block
            if (this.state.gameEndReason === null) {
                this.recorder?.onGameEnded();
            }
            this.state.gameEndReason = this.game.gameEndReason ?? null;
        });
        this.decide(false, true);
    }

    /** How the game ended, as of its first end; null while it has not ended (or an undo took the end back). */
    public get gameEndReason(): GameEndReason | null {
        return this.state.gameEndReason;
    }

    /** The `full` file of the records written so far: header, DECKS, CARDS and RECORDS. */
    public fullFile(): SwuPgnFile {
        return buildFullFile(this.game, this);
    }

    /** One view of the file in canonical form: the `full` file, or what `redact` yields from it for a seat or the public (W-46). */
    public fileFor(view: SwuPgnFileView): string {
        const full = this.fullFile();
        return serialize(view === 'full' ? full : redact(full, view));
    }

    /** `Game.continue()` is about to run the pipeline after input: the game is no longer at the last step. */
    public onContinue(): void {
        try {
            this.state.atStep = false;
        } catch (error) {
            this.reportError('continue', error);
        }
    }

    /**
     * The game was rolled back: the snapshot restored the writer state. Cut the records back to the length it holds,
     * and decide the restored decision point again, which writes its step again when the snapshot was taken before it.
     */
    public onRolledBack(): void {
        this.guard('rollback', () => {
            this.projector.invalidate();
            this.resyncAfterRestore();
            this._undos++;
            this.lastPrompt = undefined;
            this.lastPromptPlayers = [];
        });
        this.decide(true);
    }

    /** A card was put into a deck: it becomes a new entity if it comes back (W-22). */
    public onCardEnteredDeck(card: Card): void {
        this.guard('deck entry', () => {
            this.projector.markDirty(card);
            this.state.bumpGeneration(card);
        });
    }

    // the hooks the engine calls most catch their own errors rather than going through `guard`, which builds a closure
    // on every call
    public onCardEnteredZone(card: Card, zoneName: ZoneName): void {
        try {
            this.projector.markDirty(card);
            this.audiences.onCardEnteredZone(card, zoneName);
        } catch (error) {
            this.reportError('zone entry', error);
        }
    }

    /**
     * A decklist entry id the file's `DECKS` line keeps raw because it is not a `SET_NNN` id: a writer error, counted
     * once per id however many files are built. Not rollback state: an undo does not change a decklist.
     */
    public onUnparsedDeckEntryId(setCode: string): void {
        if (this.unparsedDeckEntryIds.has(setCode)) {
            return;
        }
        this.unparsedDeckEntryIds.add(setCode);
        this.reportError('DECKS entry', new Error(`decklist entry id '${setCode}' is not a SET_NNN id; written raw`));
    }

    public onAbilityLimitChanged(card: Card): void {
        try {
            this.projector.markLimitChanged(card);
        } catch (error) {
            this.reportError('ability limit', error);
        }
    }

    public onCardExhaustedChanged(card: Card): void {
        try {
            this.projector.markExhaustedChanged(card);
            this.recorder?.onExhaustedChanged(card);
        } catch (error) {
            this.reportError('exhausted state', error);
        }
    }

    /**
     * Starts the records again from the current board, as if the game began here: used by the test harness, which
     * builds its board with no decision point between the changes. Writes step 0.
     */
    public restartBaseline(): void {
        this._records.length = 0;
        this.state.reset();
        this.audiences.reset();
        this.recorder?.reset();
        this.projector.invalidate();
        this.mismatchLogged = false;
        this.diffMismatchLogged = false;
        this.prev = emptyBoard();
        this._undos = 0;
        this._errors = 0;
        this.lastPrompt = undefined;
        this.lastPromptPlayers = [];
        this.decide(false);
    }

    /**
     * `flush()`, where the looks `ending` selects end with this board: their deck cards are left out of it, and once
     * the records are written they go back unseen. A failed flush keeps `prev` and ends no look, so the retry sees them.
     */
    private flushEnding(ending: LookFilter | null, atDecision = false): void {
        let flushed = false;
        try {
            this.resyncAfterRestore();
            // while the board is still the one before this flush: the blocks name what was on it
            this.blocks?.prepare();
            // the live board, changed in place: diffed over what changed, and read only until the next projection
            const dirty = this.checkProjections ? this.projector.project(ending) : this.projector.projectChanges(ending);
            const next = this.checkProjections ? this.checkedAgainstFull(dirty, ending) : dirty;
            // a board the check replaced with the full one shares no objects with the cache: diff all of it
            const changed = next === dirty ? this.projector.lastChanged : null;
            const boardRecords = this.checkProjections && changed !== null
                ? this.checkedDiff(next, changed)
                : diffBoards(this.prev, next, changed);
            const records = this.blocks === null ? boardRecords : this.blocks.merge(boardRecords, this.prev, atDecision);
            if (countSwuPgnWriterStats) {
                swuPgnWriterStats.projections++;
                if (changed === null) {
                    swuPgnWriterStats.fullDiffs++;
                } else {
                    swuPgnWriterStats.entitiesDiffed += changed.size;
                }
                if (records.length > 0) {
                    swuPgnWriterStats.flushes++;
                }
            }
            for (const record of records) {
                this._records.push(record);
            }
            this.commitBoard(next, changed);
            this.projector.commit();
            this.state.recordsLength = this._records.length;
            flushed = true;
        } catch (error) {
            this.reportError('flush', error);
        }
        if (flushed && ending !== null) {
            this.guard('end of looks', () => this.audiences.endLooks(ending));
        }
    }

    /**
     * `next` is now the board the records describe (`prev`). Only the entities in `changed` can differ from `prev`'s,
     * so only those are written into it; with no `changed` (every entity may differ), `prev` becomes a copy of `next`,
     * which may be the projector's live board, changed in place by the next projection.
     */
    private commitBoard(next: Board, changed: ReadonlySet<string> | null): void {
        if (changed === null) {
            this.prev = { seq: next.seq, entities: { ...next.entities } };
            return;
        }
        const entities = this.prev.entities;
        for (const id of changed) {
            const entity = next.entities[id];
            if (entity === undefined) {
                // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
                delete entities[id];
            } else {
                entities[id] = entity;
            }
        }
    }

    /**
     * Writes a step at every decision point, setup's included (W-39). `force` writes the step even at an unchanged
     * decision point (the game end).
     */
    private decide(afterRollback: boolean, force = false): void {
        // a look shown at an earlier step ends now: it is visible at exactly the step of its prompt
        const seq = this.state.stepSeq;
        this.flushEnding((look) => look.seenAtSeq < seq, true);
        this.guard('step', () => {
            const prompt = this.game.getCurrentOpenPrompt() ?? null;
            const players = prompt ? this.game.getPlayers().filter((player) => prompt.activeCondition(player)) : [];
            const last = this._records[this._records.length - 1];
            const nothingNew = last !== undefined && last.t === 'step';
            // a prompt that asks both seats at once is one decision point (SPEC §8.2): one seat answering leaves the
            // same prompt open for the other, which writes no new step
            const sameSimultaneousPrompt = !afterRollback && prompt !== null && prompt === this.lastPrompt && prompt.isAllPlayerPrompt();
            // after a rollback the prompt objects are new: the restored state says whether its snapshot was taken at a step
            const samePrompt = afterRollback
                ? this.state.atStep
                : prompt === this.lastPrompt && players.length === this.lastPromptPlayers.length &&
                  players.every((player, i) => player === this.lastPromptPlayers[i]);

            if (force || !(sameSimultaneousPrompt || (nothingNew && samePrompt))) {
                const seq = this.state.stepSeq;
                this._records.push({ t: 'step', seq });
                this.state.stepSeq = seq + 1;
                if (countSwuPgnWriterStats) {
                    swuPgnWriterStats.steps++;
                }
                this.state.recordsLength = this._records.length;
                this.stepObserver?.(seq);
            }

            this.lastPrompt = prompt;
            this.lastPromptPlayers = players;
            this.state.atStep = true;
        });
    }

    /** After a snapshot restore the state holds fewer records than were written: cut them back and rebuild the board. */
    private resyncAfterRestore(): void {
        if (this.state.recordsLength > this._records.length) {
            // a state can only hold fewer records than were written: count the impossible case, keep the records
            const held = this.state.recordsLength;
            this.state.recordsLength = this._records.length;
            this.reportError('resync', new Error(`SWU-PGN: writer state holds ${held} records but only ${this._records.length} were written`));
        } else if (this.state.recordsLength < this._records.length) {
            this._records.length = this.state.recordsLength;
            this.prev = apply(this._records);
            // the rebuilt board shares no objects with the projection cache
            this.projector.invalidate();
        }
    }

    private lastStepSeq(): number | null {
        for (let i = this._records.length - 1; i >= 0; i--) {
            const record = this._records[i];
            if (record.t === 'step') {
                return record.seq;
            }
        }
        return null;
    }

    /**
     * The dirty projection checked against the full one: the full board when they differ, after counting the error and
     * dropping the cache, so one missed dirty source is not counted again at every later flush.
     */
    private checkedAgainstFull(dirty: Board, ending: LookFilter | null): Board {
        const full = this.projector.projectFull(ending);
        const difference = firstDifference(dirty, full);
        if (difference === null) {
            return dirty;
        }
        this._errors++;
        if (!this.mismatchLogged) {
            this.mismatchLogged = true;
            logger.error('SWU-PGN: writer dirty projection differs from the full projection', { ...difference, lobbyId: this.game.lobbyId });
        }
        this.projector.invalidate();
        return full;
    }

    /**
     * The diff over the changed entities checked against the full diff of the same boards: the full one's records when
     * they differ, after counting the error (logged once).
     */
    private checkedDiff(next: Board, changed: ReadonlySet<string>): SwuRecord[] {
        const full = diffBoards(this.prev, next);
        const dirty = diffBoards(this.prev, next, changed);
        this._dirtyDiffsChecked++;
        if (sameValue(dirty, full)) {
            return dirty;
        }
        this._errors++;
        if (!this.diffMismatchLogged) {
            this.diffMismatchLogged = true;
            logger.error('SWU-PGN: writer diff over the changed entities differs from the full diff', { dirty, full, lobbyId: this.game.lobbyId });
        }
        return full;
    }

    /**
     * An event's handler has run (`EventWindow.resolveEvents`, before the event's own emit): every card it names, and the
     * card whose ability raised it, is marked dirty. This is the point every resolved event passes, ahead of the unique
     * rule check (a prompt, so a decision point) and of resolving the game state (which can end the game, so a flush).
     */
    public onEventResolved(event: GameEvent): void {
        try {
            this.markEventCards(event);
            this.recorder?.onEventResolved(event);
        } catch (error) {
            this.reportError('dirty marking', error);
        }
    }

    public onEventWindowResolved(events: readonly GameEvent[]): void {
        if (this.recorder !== null) {
            try {
                this.recorder.onEventWindowResolved(events);
            } catch (error) {
                this.reportError('blocks of an event window', error);
            }
        }
    }

    /** The window's events and the game state after them are final: write the blocks they made, and the board with them. */
    public onEventWindowSettled(): void {
        if (this.recorder?.takeFlushWanted()) {
            this.flush();
        }
    }

    /**
     * A snapshot is about to be taken. The blocks that wait are written first: a rollback to the snapshot cuts the
     * records back to it and runs the game again from there, which makes none of what happened before it again.
     */
    public onTimepoint(): void {
        if (this.recorder?.pending) {
            this.flush();
        }
    }

    public onPassed(player: Player): void {
        if (this.recorder !== null) {
            this.guard('pass block', () => this.recorder.onPassed(player));
        }
    }

    public onMulliganDecided(player: Player, mulligan: boolean): void {
        if (this.recorder !== null) {
            this.guard('mulligan block', () => this.recorder.onMulliganDecided(player, mulligan));
        }
    }

    public onChoice(context: AbilityContext, player: Player, choice: SwuPgnChoice, value: string): void {
        if (this.recorder !== null) {
            this.guard('choice block', () => this.recorder.onChoice(context, player, choice, value));
        }
    }

    public onHandDiscard(context: AbilityContext, player: Player, cards: readonly Card[]): void {
        if (this.recorder !== null) {
            this.guard('discard block', () => this.recorder.onHandDiscard(context, player, cards));
        }
    }

    public onChosen(player: Player, chosen: Card | Player, options: readonly Card[] = []): void {
        if (this.recorder !== null) {
            this.guard('choice block', () => this.recorder.onChosen(player, chosen, options));
        }
    }

    public onTriggerPicked(window: object, context: AbilityContext, waiting: number): void {
        if (this.recorder !== null) {
            this.guard('trigger group', () => this.recorder.onTriggerPicked(window, context, waiting));
        }
    }

    public onDelayedEffect(context: AbilityContext): void {
        if (this.recorder !== null) {
            this.guard('delayed effect block', () => this.recorder.onDelayedEffect(context));
        }
    }

    private markEventCards(event: GameEvent): void {
        const source: unknown = event.context?.source;
        if (isCardValue(source)) {
            this.projector.markDirty(source);
        }
        const readied: unknown = readyStateEvents.has(event.name) ? Reflect.get(event, 'card') : null;
        // enumerable values without building the array; unlike Object.values this also walks inherited enumerable
        // properties, which can only mark more cards
        for (const key in event) {
            if (eventBookkeepingKeys.has(key)) {
                continue;
            }
            const value: unknown = Reflect.get(event, key);
            if (typeof value !== 'object' || value === null) {
                continue;
            }
            if (Array.isArray(value)) {
                for (const item of value as unknown[]) {
                    if (isCardValue(item)) {
                        this.projector.markDirty(item);
                    }
                }
            } else if (isCardValue(value) && value !== readied) {
                this.projector.markDirty(value);
            }
        }
    }

    /**
     * Whether the flush points project (`'flush'` mode) or only end their looks (`'decision'` mode). Not state. Specs
     * of the flush points themselves set it on a writer built in `'decision'` mode; `'event'` mode ignores it.
     */
    public projectsAtFlushPoints = false;

    private registerFlushPoints(mode: Exclude<SwuPgnWriterMode, 'off'>): void {
        if (mode === 'event') {
            for (const name of Object.values(EventName)) {
                const ending = flushEvents.get(name) ?? null;
                this.game.on(name + ':postResolve', () => this.flushEnding(ending));
            }
            this.game.on(SwuPgnEvents.DeckCardsViewed, () => this.flush());
            return;
        }
        this.projectsAtFlushPoints = this.projectsAtFlushPoints || mode === 'flush';
        for (const [name, ending] of flushEvents) {
            this.game.on(name + ':postResolve', () => {
                if (this.projectsAtFlushPoints) {
                    this.flushEnding(ending);
                } else if (ending !== null) {
                    // no board, but the look still ends at its event: a deck card shuffled away or put back is no longer
                    // known where it is, so it is no deck entity at the next step (W-24). A look that began and ended
                    // inside one step group is never written, which a writer that writes no blocks may do (W-37).
                    this.guard('end of looks', () => this.audiences.endLooks(ending));
                }
            });
        }
        // a plain writer-only emit, with no `:postResolve`: the look-move prompt opens after it, so no look ends
        this.game.on(SwuPgnEvents.DeckCardsViewed, (viewed: ILookMoveDeckCardsViewed) => {
            if (this.recorder !== null) {
                this.guard('look block', () => this.recorder.onDeckCardsViewed(viewed.player, viewed.cards));
            }
            if (this.projectsAtFlushPoints) {
                this.flush();
            }
        });
    }

    /** Runs `fn`, counting and logging (capped) any failure: the writer never breaks the game. */
    private guard(what: string, fn: () => void): void {
        try {
            fn();
        } catch (error) {
            this.reportError(what, error);
        }
    }

    private reportError(what: string, error: unknown): void {
        this._errors++;
        if (this._errors <= maxLoggedErrors) {
            logger.error(`SWU-PGN: writer ${what} failed`, { error, lobbyId: this.game.lobbyId });
        }
    }
}

/** The first entity two boards disagree on, both sides of it; null when the boards are the same. */
function firstDifference(dirty: Board, full: Board): { entity: string; dirty: unknown; full: unknown } | null {
    const ids = new Set([...Object.keys(dirty.entities), ...Object.keys(full.entities)]);
    for (const id of ids) {
        if (!sameValue(dirty.entities[id], full.entities[id])) {
            return { entity: id, dirty: dirty.entities[id], full: full.entities[id] };
        }
    }
    return null;
}

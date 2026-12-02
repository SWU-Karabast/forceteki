import type { BlockField, BlockRecord, Board, EntityId, Seat, SwuRecord } from '@swupgn/format';
import { BLOCK_KINDS, BLOCK_REFERENCE_FIELDS, ZONES } from '@swupgn/format';
import type { Card } from '../card/Card';
import type { BoardProjector } from './BoardProjector';
import type { SwuPgnWriterState } from './SwuPgnWriterState';

/** What a block names before it is written: a card, whose entity id is looked up then, or a seat. */
export type BlockRef = Card | Seat;

/**
 * A block as the recorder knows it when the event happens: its references are still cards, because an entity's id is
 * only known once the board that holds it is projected.
 */
export interface IBlockDraft {
    kind: string;
    p?: Seat;
    src?: Card;
    via?: Card;
    targets?: BlockRef[];
    options?: BlockRef[];
    amount?: number;
    group?: number;
    text?: string;
    by?: Seat;
    how?: string;
    ability?: string;

    /** The enclosing block; left out of the record when that block was never written. */
    parent?: QueuedBlock | null;

    /** A block whose parent is this block's parent too, when it has none of its own: a defeat beside the damage that caused it. */
    siblingOf?: QueuedBlock;

    /**
     * Run just before the flush that may write the block, while the board is still the one before it: fills in what
     * was not known when the event happened (targets chosen after the ability was announced, the resources paid).
     */
    finalize?: (draft: IBlockDraft) => void;

    /**
     * False while the block still waits for something that comes later (the cards chosen in a search, the play that a
     * cost was paid for). The block then stays queued through the flush, for at most `waitLimit` decision points.
     */
    waitFor?: () => boolean;

    /** The decision points a block with `waitFor` may wait through: 1 when absent, 0 to wait within its step group only. */
    waitLimit?: number;
}

/** Where a block goes among the board records of the flush that writes it (SPEC §13.1, W-53 and W-66). */
export enum BlockPlace {

    /**
     * After every `create`, `reveal` and `set` of the flush and before its closing `remove`s. So a card played from a
     * hand is named after the `set` that shows it, and a defeated token before the `remove` that ends it.
     */
    AfterMoves = 'afterMoves',

    /**
     * Before every board record of the flush: for a card that goes from a public zone into a hand, or leaves a hand
     * face down, which a block must name before the record that moves it (W-66).
     */
    BeforeMoves = 'beforeMoves',
}

/** A block waiting for the flush that writes it. `id` is its block id once written. */
export class QueuedBlock {
    public id: number | null = null;

    /** The entity each card it names had on the board before the flush: the only id a card has once it left the board. */
    public readonly idsBefore = new Map<Card, number>();

    /** Decision points a block with `waitFor` has waited through. */
    public decisionsWaited = 0;

    public constructor(
        public readonly draft: IBlockDraft,
        public place: BlockPlace
    ) {}
}

/** The reference fields each registered kind requires: a block that cannot name one of them is not written. */
const requiredReferences: ReadonlyMap<string, readonly BlockField[]> = new Map(
    BLOCK_KINDS.map((kind) => [kind.name, BLOCK_REFERENCE_FIELDS.filter((field) => kind.fields[field]?.use === 'required')])
);

/** The zones whose cards both seats see. */
const publicZones: ReadonlySet<string> = new Set(ZONES.filter((zone) => zone.opponentSees === 'public').map((zone) => zone.name));

/**
 * The blocks waiting to be written. A block is queued when its event resolves and written by the next flush, which
 * puts it among that flush's board records where its references hold (`merge`).
 */
export class BlockQueue {
    private queued: QueuedBlock[] = [];

    /** The block written under each id. A rollback takes ids back, so a block is a parent only while it still holds its id here. */
    private readonly live = new Map<number, QueuedBlock>();

    /**
     * The `remove`s held back since the last step, by entity. An ability of a card that has left the board (a defeated
     * token's When Defeated, a unit put back into its deck) resolves after it left, and its block must still name it
     * (W-53). Only the board at a step is normative (SPEC §8.2), so the `remove` of a card both seats saw, with no
     * parent, is written when the step group ends.
     */
    private readonly held = new Map<number, SwuRecord>();

    /** Blocks written, and blocks left out because a reference their kind requires named no entity (for specs and stats). */
    public written = 0;
    public dropped = 0;

    public constructor(
        private readonly state: SwuPgnWriterState,
        private readonly projector: BoardProjector
    ) {}

    public get isEmpty(): boolean {
        return this.queued.length === 0;
    }

    /** Queues a block at the end, or before `before` when that block is still waiting (a parent before its held children). */
    public add(draft: IBlockDraft, place: BlockPlace, before: QueuedBlock | null = null): QueuedBlock {
        const block = new QueuedBlock(draft, place);
        const at = before === null ? -1 : this.queued.indexOf(before);
        if (at < 0) {
            this.queued.push(block);
        } else {
            this.queued.splice(at, 0, block);
        }
        return block;
    }

    /** Ends every wait: once the game is over, nothing a block waits for (a play, a parent's announcement) can come. */
    public stopWaiting(): void {
        for (const block of this.queued) {
            delete block.draft.waitFor;
        }
    }

    /** Whether any block waits to be written. */
    public get pending(): boolean {
        return this.queued.length > 0;
    }

    /** Whether the block still waits to be written, so its draft can still change. */
    public isWaiting(block: QueuedBlock): boolean {
        return block.id === null && this.queued.includes(block);
    }

    /**
     * Forgets every waiting block: after a rollback, which makes them stale. A `remove` that was held is found again by
     * the next flush, which compares the board with the records that are left.
     */
    public clear(): void {
        this.queued = [];
        this.held.clear();
    }

    /** Forgets everything: the records start again and so do the block ids. */
    public reset(): void {
        this.queued = [];
        this.held.clear();
        this.live.clear();
        this.written = 0;
        this.dropped = 0;
    }

    /**
     * Before the flush projects: completes each waiting block and remembers the entity each card it names has on the
     * board before the flush.
     */
    public prepare(): void {
        for (const block of this.queued) {
            const draft = block.draft;
            draft.finalize?.(draft);
            this.rememberIds(block, draft.src);
            this.rememberIds(block, draft.via);
            draft.targets?.forEach((target) => this.rememberIds(block, target));
            draft.options?.forEach((option) => this.rememberIds(block, option));
        }
    }

    /**
     * `records`, the board records that follow the board `prev`, with every waiting block among them. Each block goes
     * where the entities it names exist: before the moves, after them, or just before the `remove` of a card it names
     * when that `remove` is not one of the closing ones (a token on a unit that leaves play). The blocks take their
     * ids in the order they stand, so each is greater than the one before (W-23) and a parent's is less than its
     * children's (W-52).
     */
    public merge(records: SwuRecord[], prev: Board, atDecision: boolean): SwuRecord[] {
        // the closing removes: every record from `tail` on is a remove
        let tail = records.length;
        while (tail > 0 && records[tail - 1].t === 'remove') {
            tail--;
        }
        records = this.holdRemoves(records, tail, prev, atDecision);
        if (this.queued.length === 0) {
            return atDecision ? this.withHeld(records) : records;
        }
        const queued = this.queued;
        this.queued = [];

        // where among the records each entity begins and ends, read only when a block needs it
        let spans: { created: Map<number, number>; removed: Map<number, number> } | null = null;
        const spansOf = () => {
            if (spans === null) {
                const created = new Map<number, number>();
                const removed = new Map<number, number>();
                records.forEach((record, i) => {
                    if (record.t === 'create' && typeof record.e === 'number') {
                        created.set(record.e, i);
                    } else if (record.t === 'remove' && typeof record.e === 'number') {
                        removed.set(record.e, i);
                    }
                });
                spans = { created, removed };
            }
            return spans;
        };

        /** Whether the entity exists just before the record at `at`. */
        const existsAt = (id: number, at: number): boolean => {
            if (this.held.has(id)) {
                return true;
            }
            if (at === 0) {
                return prev.entities[String(id)] !== undefined;
            }
            const born = prev.entities[String(id)] !== undefined ? -1 : spansOf().created.get(id);
            if (born === undefined || born >= at) {
                return false;
            }
            const gone = spansOf().removed.get(id);
            return gone === undefined || gone >= at;
        };
        const idAt = (block: QueuedBlock, card: Card, at: number): number | undefined => {
            const now = this.projector.entityIdOf(card);
            if (now !== undefined && existsAt(now, at)) {
                return now;
            }
            // gone from the board: the entity it was before the flush, while that one still stands
            const before = block.idsBefore.get(card);
            if (before !== undefined && existsAt(before, at)) {
                return before;
            }
            // gone since an earlier flush of this step group, its remove held back
            const retired = this.projector.retiredIdOf(card);
            return retired !== undefined && this.held.has(retired) ? retired : undefined;
        };

        /** Whether the card is still an entity once this flush is written, so a block that names it can wait. */
        const outlasts = (card: Card): boolean => {
            const now = this.projector.entityIdOf(card);
            if (now !== undefined) {
                return existsAt(now, records.length);
            }
            // gone from the board, its remove held back until the step group ends
            const retired = this.projector.retiredIdOf(card);
            return !atDecision && retired !== undefined && this.held.has(retired);
        };

        const placed: { block: QueuedBlock; at: number }[] = [];
        for (const block of queued) {
            const cards = cardsOf(block.draft);
            if (block.draft.waitFor !== undefined && !block.draft.waitFor()) {
                if (atDecision) {
                    block.decisionsWaited++;
                }
                // it waits for at most one decision point, and never past the last record that holds a card it names
                if (block.decisionsWaited <= (block.draft.waitLimit ?? 1) && cards.every(outlasts)) {
                    this.queued.push(block);
                    continue;
                }
            }
            // a block that goes before the moves names only what the board before them holds
            if (block.place === BlockPlace.BeforeMoves && cards.every((card) => idAt(block, card, 0) !== undefined)) {
                placed.push({ block, at: 0 });
                continue;
            }
            // after the moves; or before the first remove that ends a card it names, when that comes earlier
            let at = tail;
            for (const card of cards) {
                const before = block.idsBefore.get(card);
                if (before !== undefined && idAt(block, card, tail) === undefined) {
                    const gone = spansOf().removed.get(before);
                    if (gone !== undefined && gone < at && existsAt(before, gone)) {
                        at = gone;
                    }
                }
            }
            placed.push({ block, at });
        }
        if (placed.length === 0) {
            return atDecision ? this.withHeld(records) : records;
        }

        // in the order they stand; blocks at one place keep the order they were queued in
        placed.sort((a, b) => a.at - b.at);
        this.afterParents(placed);
        const out: SwuRecord[] = [];
        let copied = 0;
        for (const { block, at } of placed) {
            for (; copied < at; copied++) {
                out.push(records[copied]);
            }
            const record = this.write(block, (card) => idAt(block, card, at));
            if (record !== null) {
                out.push(record);
            }
        }
        for (; copied < records.length; copied++) {
            out.push(records[copied]);
        }
        return atDecision ? this.withHeld(out) : out;
    }

    /**
     * Moves each block that stands before its parent, both written by this flush, to just after it: a block queued
     * before the block that encloses it (a choice made while an ability's targets were chosen, before the ability was
     * announced) takes an id after its parent's (W-52).
     */
    private afterParents(placed: { block: QueuedBlock; at: number }[]): void {
        for (let i = 0; i < placed.length; i++) {
            const parent = placed[i].block.draft.parent;
            const j = parent ? placed.findIndex((item, k) => k > i && item.block === parent) : -1;
            if (j > i) {
                const [moved] = placed.splice(i, 1);
                moved.at = Math.max(moved.at, placed[j - 1].at);
                placed.splice(j, 0, moved);
                // what now stands at i has not been looked at
                i--;
            }
        }
    }

    /**
     * `records` without the closing removes that are held back until the step group ends: at a flush that is not a
     * decision point, those of cards both seats saw that have no parent.
     */
    private holdRemoves(records: SwuRecord[], tail: number, prev: Board, atDecision: boolean): SwuRecord[] {
        if (atDecision || tail === records.length) {
            return records;
        }
        const kept = records.slice(0, tail);
        for (let i = tail; i < records.length; i++) {
            const record = records[i];
            const id = record.t === 'remove' && typeof record.e === 'number' ? record.e : undefined;
            const entity = id === undefined ? undefined : prev.entities[String(id)];
            if (id !== undefined && entity !== undefined && entity.parent === undefined && publicZones.has(entity.zone)) {
                this.held.set(id, record);
            } else {
                kept.push(record);
            }
        }
        return kept;
    }

    /** The step group ends: the removes held back follow everything else. */
    private withHeld(records: SwuRecord[]): SwuRecord[] {
        if (this.held.size === 0) {
            return records;
        }
        const out = [...records, ...this.held.values()];
        this.held.clear();
        return out;
    }

    private rememberIds(block: QueuedBlock, ref: BlockRef | undefined): void {
        if (ref === undefined || typeof ref === 'number') {
            return;
        }
        const id = this.projector.entityIdOf(ref);
        if (id !== undefined) {
            block.idsBefore.set(ref, id);
        }
    }

    /**
     * The block's record, its fields in the schema's order; null, and no id taken, when a reference its kind requires
     * names no entity where the block stands. Any other reference with no entity there is left out (W-53).
     */
    private write(block: QueuedBlock, idOf: (card: Card) => number | undefined): BlockRecord | null {
        const draft = block.draft;
        const src = draft.src === undefined ? undefined : idOf(draft.src);
        const targets = refsOf(draft.targets, idOf);
        const options = refsOf(draft.options, idOf);
        const via = draft.via === undefined ? undefined : idOf(draft.via);
        const references = { src, targets, options, via };
        for (const field of requiredReferences.get(draft.kind) ?? []) {
            if (references[field as keyof typeof references] === undefined) {
                this.dropped++;
                return null;
            }
        }

        const id = this.state.takeBlockId();
        block.id = id;
        this.live.set(id, block);
        this.written++;
        const record: BlockRecord = { t: 'block', id, kind: draft.kind };
        if (draft.p !== undefined) {
            record.p = draft.p;
        }
        if (src !== undefined) {
            record.src = src;
        }
        if (targets !== undefined) {
            record.targets = targets;
        }
        if (options !== undefined) {
            record.options = options;
        }
        if (draft.amount !== undefined) {
            record.amount = draft.amount;
        }
        // a parent is one written earlier that still holds its id: a rollback hands ids out again
        const parent = draft.parent ?? draft.siblingOf?.draft.parent;
        if (parent !== undefined && parent !== null && parent.id !== null && parent.id < id && this.live.get(parent.id) === parent) {
            record.parent = parent.id;
        }
        if (via !== undefined) {
            record.via = via;
        }
        if (draft.group !== undefined) {
            record.group = draft.group;
        }
        if (draft.text !== undefined) {
            record.text = draft.text;
        }
        if (draft.by !== undefined) {
            record.by = draft.by;
        }
        if (draft.how !== undefined) {
            record.how = draft.how;
        }
        if (draft.ability !== undefined) {
            record.ability = draft.ability;
        }
        return record;
    }
}

function refsOf(refs: readonly BlockRef[] | undefined, idOf: (card: Card) => number | undefined): EntityId[] | undefined {
    if (refs === undefined) {
        return undefined;
    }
    const ids: EntityId[] = [];
    for (const ref of refs) {
        const id = typeof ref === 'number' ? seatEntity(ref) : idOf(ref);
        if (id !== undefined && !ids.includes(id)) {
            ids.push(id);
        }
    }
    return ids.length > 0 ? ids : undefined;
}

/** Every card the draft names. */
function cardsOf(draft: IBlockDraft): Card[] {
    const cards: Card[] = [];
    const add = (ref: BlockRef | undefined) => {
        if (ref !== undefined && typeof ref !== 'number') {
            cards.push(ref);
        }
    };
    add(draft.src);
    add(draft.via);
    draft.targets?.forEach(add);
    draft.options?.forEach(add);
    return cards;
}

function seatEntity(seat: Seat): EntityId {
    return seat === 1 ? 'p1' : 'p2';
}

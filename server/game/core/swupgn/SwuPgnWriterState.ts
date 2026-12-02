import type { Audience, Seat } from '@swupgn/format';
import type { Card } from '../card/Card';
import type { GameEndReason } from '../Constants';
import { GameObjectBase } from '../GameObjectBase';
import { registerState, statePrimitive, stateValue } from '../GameObjectUtils';

/**
 * Rollback-safe state for the SWU-PGN writer: entity ids, card generations, audiences and record counters.
 * It is an engine game object so that undo restores it with the rest of the game.
 */
/** A deck card someone is looking at: a temporary deck entity (W-24) until the look ends. */
export interface ISwuPgnLook {

    /** Seats that saw the card during this look. */
    readonly seats: readonly Seat[];

    /** The seq of the step the look is shown at: the next step to be written when the card was seen. */
    readonly seenAtSeq: number;
}

/** The audience bit for `'all'`, above the seat bits. */
const ALL_BIT = 4;

/** A seat's audience bit: 1 for seat 1, 2 for seat 2. */
function seatBit(seat: Seat): number {
    return 1 << (seat - 1);
}

/** The seats in a set of audience bits, ascending; a new array each time, since a board entity owns its `to`. */
function seatsOfBits(bits: number): Seat[] {
    const seats: Seat[] = [];
    if ((bits & 1) !== 0) {
        seats.push(1);
    }
    if ((bits & 2) !== 0) {
        seats.push(2);
    }
    return seats;
}

@registerState()
export class SwuPgnWriterState extends GameObjectBase {
    @stateValue() private accessor entityIds = new Map<string, number>();

    /** Each card's generation, by its uuid index (`indexOf`). */
    @stateValue() private accessor generations = new Map<number, number>();

    /**
     * Each key's audience as bits (1: seat 1, 2: seat 2, 4: everyone): a number, not an array, so a snapshot
     * serializes less. Both seat bits without the `all` bit is the list `[1,2]`, which a public file does not hold (SPEC §10.2).
     */
    @stateValue() private accessor audiences = new Map<string, number>();
    @stateValue() private accessor looks = new Map<string, ISwuPgnLook>();
    @statePrimitive() private accessor nextId = 1;

    /** Number of records written so far. */
    @statePrimitive() public accessor recordsLength = 0;

    /** The next seq to write; the first step is 0 (W-38). */
    @statePrimitive() public accessor stepSeq = 0;

    /** The next block id: block ids count up from 1, each greater than every one before it (W-23). */
    @statePrimitive() private accessor nextBlockId = 1;

    /** The next `group` number: one for each set of blocks that happened at the same time. */
    @statePrimitive() private accessor nextGroup = 1;

    /** How the game ended, as of the first `endGame` (the `Reason` tag); null while it has not. An undo past game end clears it. */
    @statePrimitive() public accessor gameEndReason: GameEndReason | null = null;

    /**
     * True from a written (or skipped no-op) step until the game next continues after input. A snapshot taken
     * while it holds was taken at that step, so a rollback to it must not write the step again.
     */
    @statePrimitive() public accessor atStep = false;

    /**
     * Not state: told when a snapshot restore sets this object's state. The pipeline can run (and the writer flush)
     * inside a rollback before `Game` reports it, so the writer's projection cache is dropped here.
     */
    public onRestored: (() => void) | null = null;

    /**
     * Not state: each card uuid's current key, so `cardKey` builds no string per call. Dropped wherever a generation
     * changes: `bumpGeneration` (that uuid), `reset` and a snapshot restore (all).
     */
    private readonly keyCache = new Map<string, string>();

    /**
     * Not state: a small number for each uuid the writer has keyed, so the keys a snapshot copies are a few characters
     * rather than a uuid. Assigned on first sight and kept for the writer's life, `reset` included: a rollback can
     * restore keys built from it, even from before a baseline restart, so it never forgets or reassigns one.
     */
    private readonly uuidIndex = new Map<string, number>();

    private indexOf(uuid: string): number {
        let index = this.uuidIndex.get(uuid);
        if (index === undefined) {
            index = this.uuidIndex.size;
            this.uuidIndex.set(uuid, index);
        }
        return index;
    }

    protected override afterSetState(): void {
        this.keyCache.clear();
        this.onRestored?.();
    }

    // Nothing references this object, so the snapshot system must be told to keep it.
    // eslint-disable-next-line @typescript-eslint/class-literal-property-style
    public override get alwaysTrackState(): boolean {
        return true;
    }

    /** Back to a new game's state: no ids, generations or audiences, nothing written. */
    public reset(): void {
        this.keyCache.clear();
        this.entityIds = new Map<string, number>();
        this.generations = new Map<number, number>();
        this.audiences = new Map<string, number>();
        this.looks = new Map<string, ISwuPgnLook>();
        this.nextId = 1;
        this.recordsLength = 0;
        this.stepSeq = 0;
        this.atStep = false;
        this.gameEndReason = null;
        this.nextBlockId = 1;
        this.nextGroup = 1;
    }

    /** A new block id (W-23). */
    public takeBlockId(): number {
        return this.nextBlockId++;
    }

    /** A new `group` number. */
    public takeGroup(): number {
        return this.nextGroup++;
    }

    /** Entity id for a key; assigned on first sight and never reused (W-21). */
    public entityIdFor(key: string): number {
        let id = this.entityIds.get(key);
        if (id === undefined) {
            id = this.nextId;
            this.nextId = id + 1;
            this.entityIds.set(key, id);
        }
        return id;
    }

    public hasEntity(key: string): boolean {
        return this.entityIds.has(key);
    }

    /** Forget the key's entity; its id is retired, so the key gets a fresh one if it comes back. */
    public retire(key: string): void {
        this.entityIds.delete(key);
        this.audiences.delete(key);
        this.looks.delete(key);
    }

    /** Records that `seats` see the deck card with this key now; a card seen again is shown at the next step again. */
    public addLook(key: string, seats: Seat[] | 'all'): void {
        const seen = new Set<Seat>(this.looks.get(key)?.seats ?? []);
        for (const seat of seats === 'all' ? [1, 2] as Seat[] : seats) {
            seen.add(seat);
        }
        this.looks.set(key, { seats: [...seen].sort((a, b) => a - b), seenAtSeq: this.stepSeq });
    }

    public lookAt(key: string): ISwuPgnLook | undefined {
        return this.looks.get(key);
    }

    public hasLooks(): boolean {
        return this.looks.size > 0;
    }

    public lookKeys(): string[] {
        return [...this.looks.keys()];
    }

    /** Ends the look without retiring the key: the card left the deck and stays the same entity. */
    public endLook(key: string): void {
        this.looks.delete(key);
    }

    /** The key of a card's current generation: the same card after it re-entered a deck has another (W-22). */
    public cardKey(card: Card): string {
        const uuid = card.uuid;
        let key = this.keyCache.get(uuid);
        if (key === undefined) {
            const index = this.indexOf(uuid);
            key = `${index}#${this.generations.get(index) ?? 0}`;
            this.keyCache.set(uuid, key);
        }
        return key;
    }

    /** Called each time the card enters a deck, so the card becomes a new entity. */
    public bumpGeneration(card: Card): void {
        this.keyCache.delete(card.uuid);
        const index = this.indexOf(card.uuid);
        this.generations.set(index, (this.generations.get(index) ?? 0) + 1);
    }

    /** The key of a lasting or delayed effect's entity (W-31): never equal to a card's key, which holds a `#`. */
    public effectKey(effectUuid: string): string {
        return `e${this.indexOf(effectUuid)}`;
    }

    public audienceOf(key: string): Seat[] {
        return seatsOfBits(this.audiences.get(key) ?? 0);
    }

    /**
     * The key's audience with `seat` added, as `audienceFor` writes it: `'all'` when it is known to all, otherwise the
     * seats in ascending order.
     */
    public audienceWith(key: string, seat: Seat | null): Audience {
        const bits = this.audiences.get(key) ?? 0;
        if ((bits & ALL_BIT) !== 0) {
            return 'all';
        }
        return seatsOfBits(seat === null ? bits : bits | seatBit(seat));
    }

    /** Whether the key's audience is `'all'`: shown to everyone, not only to both seats. */
    public isKnownToAll(key: string): boolean {
        return ((this.audiences.get(key) ?? 0) & ALL_BIT) !== 0;
    }

    /** Union only: an audience never narrows. */
    public widen(key: string, seats: Seat[] | 'all'): void {
        let bits = this.audiences.get(key) ?? 0;
        if (seats === 'all') {
            bits |= seatBit(1) | seatBit(2) | ALL_BIT;
        } else {
            for (const seat of seats) {
                bits |= seatBit(seat);
            }
        }
        this.audiences.set(key, bits);
    }
}

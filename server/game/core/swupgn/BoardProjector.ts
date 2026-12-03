import type { Attrs, Board, Entity } from '@swupgn/format';
import type { Attack } from '../attack/Attack';
import type { Card } from '../card/Card';
import type { IPlayableOrDeployableCard } from '../card/baseClasses/PlayableOrDeployableCard';
import type { Game } from '../Game';
import type { Player } from '../Player';
import type { Zone } from '../../Interfaces';
import { PhaseName, SwuGameFormat, ZoneName } from '../Constants';
import { EnumHelpers } from '../utils/EnumHelpers';
import type { AudienceTracker, LookFilter } from './AudienceTracker';
import type { SwuPgnWriterState } from './SwuPgnWriterState';
import type { ICardAudiences, SeatOf } from './projectCards';
import { assignPlaces, assignZonePlaces, cardAudience, parentOf, projectCardEntity, projectCards, projectedCardId, seatAmong, zoneOfEntity } from './projectCards';
import { abilityUsesOf, projectEffects } from './projectEffects';
import { countSwuPgnWriterStats, swuPgnWriterStats } from './SwuPgnWriterStats';
import { cardIdOf } from './SwuPgnCardIds';
import { sameValue } from './diffBoards';

/** A card's entity as the last projection that read the card wrote it, with what decides whether it can be reused. */
interface ICachedCard {
    readonly key: string;
    readonly id: number;

    /** `id` as the board's entity key. */
    readonly idKey: string;
    readonly zone: string;

    /** The engine zone that held the card then: its places are counted again when the card is read again or loses its entity. */
    readonly engineZone: Zone;
    readonly entity: Entity;

    /** The card that held it then: when either changes, so may the other. */
    readonly parent: Card | null;

    /** An ongoing effect applied to it then: outside play, only such a card changes when the effects do. */
    readonly affected: boolean;
}

/** An engine zone that holds card entities, as it was when their places were last counted. */
interface IPlacedZone {
    readonly zone: Zone;

    /** The zone's cards then, in its order: a copy, since the engine may change the array it handed out in place. */
    readonly cards: Card[];

    /**
     * The array the zone's `cards` returned then. A zone whose cards are a readonly state array (`SimpleZone`: the arenas,
     * hand, discard, resource row, capture and set-aside zones) replaces that array on every change, so the same array
     * means the same cards; a zone that builds a new array on each read (the base zone, a deck) is compared card by card.
     */
    held: readonly Card[] | null;

    /** The groups counted then, each by the number that names it. */
    readonly groups: number[];

    /** A card was read again here, or lost its entity here, since then. */
    stale: boolean;
}

/**
 * Projects the live game into an SWU-PGN board: the full state after one decision.
 * Attributes that do not apply are omitted, never written as null (W-36).
 *
 * `project()` re-reads only the cards marked dirty since the last projection and reuses the cached entities of the
 * rest; `projectFull()` re-reads every card and is the oracle the dirty path is checked against. The cache is plain
 * memory, not rollback state: `invalidate()` drops it after a rollback or a baseline restart.
 *
 * A card is re-read when:
 * - it was marked dirty (it changed zone, it was shown, its ability limit changed, or a resolved event named it), or it
 *   holds or is held by such a card, now or at its last projection,
 * - it is a deck card someone is looking at (its key and entity id change only when it enters a deck, which marks it,
 *   or on a rollback or baseline restart, which invalidate the cache),
 * - the ongoing-effect engine changed what it applies since the last projection, and the card is in play, or an
 *   ongoing effect applies to it now or did when it was last read (Smuggle given to the cards of a resource row),
 * - the cache was invalidated: then every card is.
 * A phase or round change reads no card by itself: what it changes is marked where it changes (readying, limit resets,
 * effects ending). A clean cached card's zone is not read again: a zone change passes the zone hook, which marks it.
 *
 * A card that was only exhausted or readied (`markExhaustedChanged`, and nothing above) has its cached entity's
 * `exhausted` set again, not every attribute read: nothing else on it changes with its ready state, except through an
 * ongoing effect, and an effect change reads the cards in play again. A card that is read again and comes out the same
 * keeps its cached entity: the diff skips it, and its zone's places are not counted again for it.
 *
 * `g`, `p1`, `p2` and the effect entities are re-projected every time (they are cheap); one equal to its last
 * projection keeps that object, so the diff skips it.
 *
 * Places (`pos`) are read from the engine's zones, since a zone's order changes without its cards being marked. Every
 * engine zone that holds entities is compared with its cards at the last count on every projection, and counted again
 * only when they differ or when one of its cards was read again or lost its entity (`assignChangedPlaces`).
 *
 * Only the cards that can have changed are visited (`cardsToVisit`): the marked ones, the deck cards someone is or
 * was looking at, the captives (their captor's leaving play changes them with no hook), the cards holding or held by
 * a marked card (`spreadDirtyToParentsAndChildren`), and every card with an entity when the ongoing effects changed. A
 * deck card nobody sees is never touched, and a clean card is not visited at all: the card entities are kept between
 * projections (`cardEntities`) and only the visited ones are written, so a projection costs what changed, not the
 * board. A projection that reads every card walks `game.allCards` and rebuilds the cache. `lastChanged` names the
 * entities written anew or removed since the board the writer last committed, so it diffs only those.
 */
export class BoardProjector {
    private readonly cache = new Map<Card, ICachedCard>();

    /**
     * The last projected board's entities, by id: kept between projections and written only where an entity changed
     * (`projectChanges`), so a projection costs what changed, not the board. `project()` returns a copy.
     */
    private live: Record<string, Entity> = {};

    /** `live` as a board, the same object every time: the writer diffs against it and reads it before the next projection. */
    private readonly liveBoard: Board = { seq: null, entities: this.live };

    /** The cached cards each card held at their last projection (`ICachedCard.parent`): a marked card's children are read too. */
    private readonly childrenOf = new Map<Card, Set<Card>>();

    /** The cached cards in a deck (a look) and in a capture zone: visited on every projection. */
    private readonly cachedDeckCards = new Set<Card>();
    private readonly cachedCaptives = new Set<Card>();
    private readonly dirty = new Set<Card>();

    /** Cards exhausted or readied since the last projection: only their `exhausted` is read again, unless they are dirty. */
    private readonly exhaustChanged = new Set<Card>();

    /** The id of the entity each card last stopped having. */
    private readonly retired = new WeakMap<Card, number>();

    /** Each seat's deck as it was last read, and the `deckOrder` written for it: a deck that did not change keeps its array. */
    private readonly deckOrders = new Map<Player, { cards: readonly Card[]; ids: string[] }>();

    /** The engine zones that hold card entities, or held one when a card of theirs was last marked. */
    private readonly placedZones = new Map<Zone, IPlacedZone>();

    /** `placedZones` as a list: every projection walks it. */
    private placedZoneList: IPlacedZone[] = [];

    /** The engine zone each group of places was last counted in: a group counted in two zones is not counted zone by zone. */
    private readonly groupZones = new Map<number, Zone>();

    /** A group of places spans two engine zones: every zone is counted on every projection, until the cache is invalidated. */
    private placesSpanZones = false;
    private readonly placeCounters = new Map<number, number>();
    private rereadAll = true;
    private lastEffectChange = -1;
    private lastAttack: Attack | null = null;
    private lastAttackCards: readonly Card[] = [];
    private readonly reread = new Set<Card>();

    /** The cards whose entity this projection wrote as a new object, which no earlier board holds. */
    private readonly fresh = new Set<Card>();
    private changed: Set<string> | null = null;
    private committed = false;
    private visitedCards: Iterable<Card> = [];

    /** The cards a projection that reuses entities visits: kept between projections, so none builds a new set. */
    private readonly visit = new Set<Card>();

    /** The cards that are the source of an effect entity on the last board: their controller is the effect's owner. */
    private lastEffectSources = new Set<Card>();
    private lastEffectIds: string[] = [];

    /** An ability limit changed since the last projection: a delayed effect's activity follows its limit. */
    private limitChanged = false;

    /** `g`, the seats and the effects as the last projection wrote them, by entity id. */
    private lastAlwaysProjected = new Map<string, Entity>();

    /** The map the next projection fills in place of `lastAlwaysProjected`: the two are swapped, so none is built per projection. */
    private nextAlwaysProjected = new Map<string, Entity>();

    /** Each card's index in `game.allCards`, the order a projection reads new cards in (so ids are assigned as in `projectFull`). */
    private readonly cardOrder = new Map<Card, number>();

    /** Whether a winner no seat maps to was reported: once per projector, though every projection meets it again. */
    private unmappedWinnerReported = false;

    /** `reportError` counts a writer error the projection works around rather than throws on (the writer's counter). */
    public constructor(
        private readonly game: Game,
        private readonly state: SwuPgnWriterState,
        private readonly audiences: AudienceTracker,
        private readonly reportError: (what: string, error: unknown) => void = () => undefined
    ) {}

    /** The cards the last `project()` read rather than reused (for specs). */
    public get lastReread(): ReadonlySet<Card> {
        return this.reread;
    }

    /**
     * The entity ids the projections since the last `commit()` wrote anew or removed: every other entity on the last
     * board is the object the committed board held. Null when one of them read every card (the first one, or after a
     * phase or round change or an invalidation): then any entity may have changed.
     */
    public get lastChanged(): ReadonlySet<string> | null {
        return this.changed;
    }

    /**
     * The last projected board is now the board the records describe (the writer's `prev`): the next projection's
     * `lastChanged` starts again from it. Without a commit (a flush that failed, or a spec's own projection) the
     * changes keep adding up, so they stay relative to the board last committed.
     */
    public commit(): void {
        this.committed = true;
    }

    /**
     * The cards the last `project()` visited (for specs): the cards with entities and the ones marked, never a deck card
     * nobody sees; every card when it read every card.
     */
    public get lastVisited(): ReadonlySet<Card> {
        return new Set(this.visitedCards);
    }

    /** The zone (the format's name for it) of the card's entity on the board last projected; undefined when it had none there. */
    public lastZoneOf(card: Card): string | undefined {
        return this.cache.get(card)?.zone;
    }

    /** The id of the card's entity on the board last projected; undefined when it had none there. */
    public entityIdOf(card: Card): number | undefined {
        return this.cache.get(card)?.id;
    }

    /** The id of the entity the card last stopped having, for a block that names a card that has just left the board. */
    public retiredIdOf(card: Card): number | undefined {
        return this.retired.get(card);
    }

    /** The card's entity may have changed: read it at the next projection. */
    public markDirty(card: Card): void {
        this.dirty.add(card);
    }

    /**
     * The card was exhausted or readied: read its `exhausted` again at the next projection. A card with no entity yet,
     * or none with an `exhausted` attribute, is read in full.
     */
    public markExhaustedChanged(card: Card): void {
        if (this.cache.has(card)) {
            this.exhaustChanged.add(card);
        } else {
            this.dirty.add(card);
        }
    }

    /** The card's ability limit changed: read it, and the effect entities, at the next projection. */
    public markLimitChanged(card: Card): void {
        this.dirty.add(card);
        this.limitChanged = true;
    }

    /** Forgets every cached entity: the next projection reads every card. */
    public invalidate(): void {
        this.clearCache();
        this.changed = null;
        this.committed = false;
        this.dirty.clear();
        this.exhaustChanged.clear();
        this.rereadAll = true;
        this.lastAlwaysProjected.clear();
        this.lastEffectSources.clear();
        this.lastEffectIds = [];
        this.placedZones.clear();
        this.placedZoneList = [];
        this.groupZones.clear();
        this.placesSpanZones = false;
    }

    /**
     * The board now, as a new object (for specs, and the writer's check against `projectFull`). `ending` selects the
     * looks that end with this board: their deck cards are left out.
     */
    public project(ending: LookFilter | null = null): Board {
        return { seq: null, entities: { ...this.projectChanges(ending).entities } };
    }

    /**
     * Brings the live board up to date and returns it: the same object every time, changed in place, so it holds only
     * until the next projection. `lastChanged` names what changed since the last commit. `ending` as in `project()`.
     */
    public projectChanges(ending: LookFilter | null = null): Board {
        const players = this.game.getPlayers();
        const seatOf: SeatOf = (player) => seatAmong(players, player);
        const abilityUsesOfCard = (card: Card) => abilityUsesOf(card, players);
        const audiences = this.cardAudiences(ending);

        const effectChange = this.game.ongoingEffectEngine.changeCount;
        const all = this.rereadAll;
        const effectsChanged = effectChange !== this.lastEffectChange;
        this.markAttackChange();

        if (this.committed) {
            this.changed = new Set<string>();
            this.committed = false;
        }
        if (all) {
            this.changed = null;
        }
        const changed = this.changed;
        this.reread.clear();
        this.fresh.clear();
        // a card entity that appeared, went or took a new id changes the effect entities that name it
        let cardEntitiesChanged = all;
        let cards: Iterable<Card>;
        if (all) {
            // every card is read and the cache rebuilt, so an entry for a card no longer in the game does not linger
            this.clearCache();
            this.lastAlwaysProjected.clear();
            const allCards = this.game.allCards;
            this.rememberCardOrder(allCards);
            cards = allCards;
        } else {
            const visit = this.cardsToVisit(audiences, effectsChanged);
            this.spreadDirtyToParentsAndChildren(visit);
            cards = this.inProjectionOrder(visit);
        }

        const entities = this.live;
        this.addSeatAndGameEntities(entities, players, seatOf);

        let visited = 0;
        for (const card of cards) {
            visited++;
            const cached = this.cache.get(card);
            // a clean cached card keeps its zone, key and id: a zone change passes the zone hook, a deck entry the deck
            // hook (both mark it), and a rollback or baseline restart invalidates the cache; so its zone is not read again
            if (
                !all && cached !== undefined && cached.zone !== 'deck' && !this.dirty.has(card) &&
                !(effectsChanged && (inPlayZones.has(cached.zone) || cached.affected || card.hasAnyOngoingEffect()))
            ) {
                if (this.exhaustChanged.has(card) && cached.entity.a.exhausted !== undefined && card.canBeExhausted()) {
                    this.patchExhausted(card, cached, changed);
                    continue;
                }
                if (!this.exhaustChanged.has(card)) {
                    // its entity is already in `cardEntities`
                    if (countSwuPgnWriterStats) {
                        swuPgnWriterStats.cardsReused++;
                    }
                    continue;
                }
            }
            const zone = zoneOfEntity(card, audiences);
            if (zone === null) {
                if (cached !== undefined) {
                    this.uncache(card, cached);
                    this.retired.set(card, cached.id);
                    this.markPlacesStale(cached.engineZone);
                    changed?.add(cached.idKey);
                    cardEntitiesChanged = true;
                }
                continue;
            }
            // a card with an entity is in a zone (`zoneOfEntity`)
            const engineZone = card.zone;
            const key = this.state.cardKey(card);
            const parent = parentOf(card);
            // projected before its own id is taken, as `projectCards` does, so a new parent's id comes first in both paths
            const entity = projectCardEntity(card, zone, this.state, seatOf, abilityUsesOfCard, audiences, parent);
            const id = this.state.entityIdFor(key);
            this.reread.add(card);
            if (countSwuPgnWriterStats) {
                swuPgnWriterStats.cardsRead++;
            }
            if (cached !== undefined && cached.id === id && cached.engineZone === engineZone) {
                // read again and the same: the cached entity stays, with its place, which the zone's order decides
                // (`assignChangedPlaces` compares it), since its group (zone, seat, parent) is the cached one's
                entity.a.pos = cached.entity.a.pos;
                if (sameValue(entity, cached.entity)) {
                    const affected = card.hasAnyOngoingEffect();
                    const parentCard = parent?.card ?? null;
                    if (affected !== cached.affected || parentCard !== cached.parent) {
                        this.recache(card, cached, { ...cached, affected, parent: parentCard });
                    }
                    continue;
                }
            }
            this.markPlacesStale(engineZone);
            if (cached !== undefined && cached.engineZone !== engineZone) {
                this.markPlacesStale(cached.engineZone);
            }
            const idKey = cached !== undefined && cached.id === id ? cached.idKey : String(id);
            if (cached === undefined || cached.id !== id) {
                cardEntitiesChanged = true;
                if (cached !== undefined) {
                    changed?.add(cached.idKey);
                    this.removeEntity(cached.idKey);
                }
            }
            changed?.add(idKey);
            this.recache(card, cached, {
                key, id, idKey, zone, engineZone, entity, parent: parent?.card ?? null, affected: card.hasAnyOngoingEffect()
            });
            this.fresh.add(card);
            this.live[idKey] = entity;
        }

        this.assignChangedPlaces(changed);

        this.addTurnState(entities.g, seatOf, (card) => this.cache.get(card)?.id);

        this.dirty.clear();
        this.exhaustChanged.clear();
        this.rereadAll = false;
        this.lastEffectChange = effectChange;
        this.visitedCards = cards;
        if (countSwuPgnWriterStats && !all) {
            swuPgnWriterStats.cardsVisited += visited;
        }

        const effectIds = cardEntitiesChanged || effectsChanged || this.limitChanged || this.rereadAnEffectSource()
            ? this.addEffects(entities, seatOf, audiences, this.lastEffectSources)
            : this.keepEffects(entities);
        this.limitChanged = false;
        this.lastEffectIds = effectIds;
        this.keepUnchangedAlwaysProjected(entities, effectIds, changed);
        return this.liveBoard;
    }

    /**
     * A card that was only exhausted or readied: its cached entity with `exhausted` read again, a new object when it
     * changed. Its zone, seat and parent did not change, so neither did its place.
     */
    private patchExhausted(card: IPlayableOrDeployableCard, cached: ICachedCard, changed: Set<string> | null): void {
        this.reread.add(card);
        const exhausted = card.exhausted;
        if (exhausted === cached.entity.a.exhausted) {
            return;
        }
        const entity: Entity = { ...cached.entity, a: { ...cached.entity.a, exhausted } };
        this.cache.set(card, { ...cached, entity });
        this.fresh.add(card);
        this.live[cached.idKey] = entity;
        changed?.add(cached.idKey);
    }

    /** Empties the cache and what is kept with it: the card entities and the indexes of the cached cards. */
    private clearCache(): void {
        this.cache.clear();
        this.live = {};
        this.liveBoard.entities = this.live;
        this.childrenOf.clear();
        this.cachedDeckCards.clear();
        this.cachedCaptives.clear();
    }

    /** Caches the card's entity as `next`, keeping the indexes of the cached cards; `cached` is its entry before. */
    private recache(card: Card, cached: ICachedCard | undefined, next: ICachedCard): void {
        if (cached !== undefined && (cached.parent !== next.parent || cached.zone !== next.zone)) {
            this.unindex(card, cached);
        }
        if (cached === undefined || cached.parent !== next.parent || cached.zone !== next.zone) {
            if (next.parent !== null) {
                let children = this.childrenOf.get(next.parent);
                if (children === undefined) {
                    children = new Set();
                    this.childrenOf.set(next.parent, children);
                }
                children.add(card);
            }
            if (next.zone === 'deck') {
                this.cachedDeckCards.add(card);
            } else if (next.zone === 'captured') {
                this.cachedCaptives.add(card);
            }
        }
        this.cache.set(card, next);
    }

    /** The card no longer has an entity: forgets its cache entry, its indexes and its entity. */
    private uncache(card: Card, cached: ICachedCard): void {
        this.unindex(card, cached);
        this.cache.delete(card);
        this.removeEntity(cached.idKey);
    }

    private removeEntity(idKey: string): void {
        // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
        delete this.live[idKey];
    }

    private unindex(card: Card, cached: ICachedCard): void {
        if (cached.parent !== null) {
            const children = this.childrenOf.get(cached.parent);
            children?.delete(card);
            if (children?.size === 0) {
                this.childrenOf.delete(cached.parent);
            }
        }
        this.cachedDeckCards.delete(card);
        this.cachedCaptives.delete(card);
    }

    /** A card with an entity was read again in the engine zone, or lost its entity there: its places are counted again. */
    private markPlacesStale(zone: Zone): void {
        const placed = this.placedZones.get(zone);
        if (placed !== undefined) {
            placed.stale = true;
            return;
        }
        const added: IPlacedZone = { zone, cards: [], held: null, groups: [], stale: true };
        this.placedZones.set(zone, added);
        this.placedZoneList.push(added);
    }

    /**
     * Gives the card entities their places. They are read from the engine's zones on every projection: a card that
     * leaves a zone moves the cards after it, and the resource row is reordered, without any of those cards being
     * marked. A zone is counted again when it does not hold the cards it held at its last count in the same order, or
     * when one of its cards was read again or lost its entity (`markPlacesStale`): an entity's group (its zone, seat
     * and parent) changes only when its card is read again. The other zones' entities keep their places.
     *
     * That counts each zone by itself, which is `assignPlaces` as long as no group has entities in two engine zones.
     * When one does, every zone is counted together, as `projectFull` counts them.
     */
    private assignChangedPlaces(changed: Set<string> | null): void {
        const entityOf = (card: Card): Entity | undefined => this.cache.get(card)?.entity;
        const place = (card: Card, entity: Entity, pos: number): void => {
            if (this.fresh.has(card)) {
                // written anew on this pass, so no earlier board holds this object
                entity.a.pos = pos;
                return;
            }
            const cached = this.cache.get(card);
            if (cached === undefined) {
                return;
            }
            const moved: Entity = { ...entity, a: { ...entity.a, pos } };
            this.cache.set(card, { ...cached, entity: moved });
            this.live[cached.idKey] = moved;
            changed?.add(cached.idKey);
        };

        if (this.placesSpanZones) {
            assignPlaces(this.cache.keys(), entityOf, place);
            return;
        }
        // the zones that still hold an entity are moved up the list as it is walked
        const list = this.placedZoneList;
        let kept = 0;
        for (const placed of list) {
            const held = placed.zone.cards;
            if (!placed.stale && held === placed.held) {
                list[kept++] = placed;
                continue;
            }
            placed.held = held;
            if (placed.stale || !sameCards(placed.cards, held)) {
                const found = this.countZonePlaces(placed, held, entityOf, place);
                if (found === null) {
                    this.placesSpanZones = true;
                    assignPlaces(this.cache.keys(), entityOf, place);
                    return;
                }
                if (found === 0) {
                    // it holds no entity: it is listed again when a card is read in it
                    this.placedZones.delete(placed.zone);
                    continue;
                }
            }
            list[kept++] = placed;
        }
        list.length = kept;
    }

    /**
     * Counts the places of one engine zone's entities and remembers what was counted. Returns how many of its cards
     * have an entity, or null when one of its groups was counted in another zone: then its places are not its own to
     * count.
     */
    private countZonePlaces(
        placed: IPlacedZone,
        held: readonly Card[],
        entityOf: (card: Card) => Entity | undefined,
        place: (card: Card, entity: Entity, pos: number) => void
    ): number | null {
        const { zone, cards, groups } = placed;
        const counters = this.placeCounters;
        counters.clear();
        const found = assignZonePlaces(zone, held, entityOf, place, counters);
        placed.stale = false;

        for (const group of groups) {
            if (!counters.has(group) && this.groupZones.get(group) === zone) {
                this.groupZones.delete(group);
            }
        }
        groups.length = 0;
        for (const group of counters.keys()) {
            const other = this.groupZones.get(group);
            if (other === undefined) {
                this.groupZones.set(group, zone);
            } else if (other !== zone) {
                return null;
            }
            groups.push(group);
        }

        cards.length = held.length;
        for (let i = 0; i < held.length; i++) {
            cards[i] = held[i];
        }
        return found;
    }

    /**
     * The effect entities of the last board, unchanged: nothing they are read from changed (the effects themselves,
     * the entities they name, a delayed effect's limit, or a source's controller, which marks the source).
     */
    private keepEffects(entities: Board['entities']): string[] {
        for (const id of this.lastEffectIds) {
            entities[id] = this.lastAlwaysProjected.get(id);
        }
        return this.lastEffectIds;
    }

    private rereadAnEffectSource(): boolean {
        if (this.lastEffectSources.size === 0) {
            return false;
        }
        for (const card of this.reread) {
            if (this.lastEffectSources.has(card)) {
                return true;
            }
        }
        return false;
    }

    /**
     * `g`, the seats and the effect entities are projected every time. One equal to its entity at the last projection
     * is replaced by that object, so the diff skips it; one that differs, appeared or went is added to `changed`.
     */
    private keepUnchangedAlwaysProjected(entities: Board['entities'], effectIds: readonly string[], changed: Set<string> | null): void {
        const now = this.nextAlwaysProjected;
        now.clear();
        for (const id of seatAndGameIds) {
            this.keepIfUnchanged(entities, id, now, changed);
        }
        for (const id of effectIds) {
            this.keepIfUnchanged(entities, id, now, changed);
        }
        for (const id of this.lastAlwaysProjected.keys()) {
            if (!now.has(id)) {
                changed?.add(id);
                if (entities === this.live) {
                    this.removeEntity(id);
                }
            }
        }
        this.nextAlwaysProjected = this.lastAlwaysProjected;
        this.lastAlwaysProjected = now;
    }

    private keepIfUnchanged(entities: Board['entities'], id: string, now: Map<string, Entity>, changed: Set<string> | null): void {
        const last = this.lastAlwaysProjected.get(id);
        if (last !== undefined && sameValue(last, entities[id])) {
            entities[id] = last;
        } else {
            changed?.add(id);
        }
        now.set(id, entities[id]);
    }

    /** `project()` reading every card, with no cache: the oracle. It neither reads nor changes the cache. */
    public projectFull(ending: LookFilter | null = null): Board {
        const players = this.game.getPlayers();
        const seatOf: SeatOf = (player) => seatAmong(players, player);
        const audiences = this.cardAudiences(ending);
        const entities = this.seatAndGameEntities(players, seatOf);
        projectCards(this.game.allCards, this.state, seatOf, (card) => abilityUsesOf(card, players), audiences, entities);
        const entityOf = (card: Card): Entity | undefined => {
            const id = projectedCardId(card, this.state, entities);
            return id === undefined ? undefined : entities[String(id)];
        };
        assignPlaces(this.game.allCards, entityOf, (_card, entity, pos) => {
            entity.a.pos = pos;
        });
        this.addTurnState(entities.g, seatOf, (card) => projectedCardId(card, this.state, entities));
        this.addEffects(entities, seatOf, audiences);
        return { seq: null, entities };
    }

    private cardAudiences(ending: LookFilter | null): ICardAudiences {
        const viewed = this.audiences.viewedDeckCards(ending);
        // no look is open on most projections: the same audiences then, with no new set
        if (viewed.length === 0) {
            this.noLookAudiences ??= { audienceFor: this.audienceFor, viewedDeckCards: new Set() };
            return this.noLookAudiences;
        }
        return { audienceFor: this.audienceFor, viewedDeckCards: new Set(viewed) };
    }

    private readonly audienceFor: ICardAudiences['audienceFor'] = (card, zone, owner) => this.audiences.audienceFor(card, zone, owner);
    private noLookAudiences: ICardAudiences | null = null;

    private addSeatAndGameEntities(entities: Board['entities'], players: readonly Player[], seatOf: SeatOf): void {
        entities.g = this.projectGame(seatOf);
        entities.p1 = this.projectSeat(players[0]);
        entities.p2 = this.projectSeat(players[1]);
    }

    private seatAndGameEntities(players: readonly Player[], seatOf: SeatOf): Board['entities'] {
        return {
            g: this.projectGame(seatOf),
            p1: this.projectSeat(players[0]),
            p2: this.projectSeat(players[1])
        };
    }

    /** Adds the effect entities to `entities` and returns their ids; `sources`, when given, is refilled with their source cards. */
    private addEffects(entities: Board['entities'], seatOf: SeatOf, audiences: ICardAudiences, sources: Set<Card> | null = null): string[] {
        sources?.clear();
        const effects = projectEffects(
            this.game,
            this.state,
            seatOf,
            (card) => projectedCardId(card, this.state, entities),
            (card) => cardAudience(card, seatOf, audiences),
            sources
        );
        Object.assign(entities, effects);
        return Object.keys(effects);
    }

    /**
     * The cards a projection that reuses entities must visit: every card marked dirty or exhausted (it may have gained
     * an entity, lost it or changed), the deck cards someone is looking at and those that had an entity as such (a look
     * that ends takes it away), the captives (`spreadDirtyToParentsAndChildren` checks their captor), and every card
     * with an entity when the ongoing effects changed. A card with an entity that is none of these is clean: its entity
     * stays as it is in `cardEntities`. A deck card with no entity is not visited: it can gain one only by leaving the
     * deck, or by being looked at, both of which mark it.
     */
    private cardsToVisit(audiences: ICardAudiences, effectsChanged: boolean): Set<Card> {
        const visit = this.visit;
        visit.clear();
        if (effectsChanged) {
            for (const card of this.cache.keys()) {
                visit.add(card);
            }
        }
        for (const card of this.dirty) {
            visit.add(card);
        }
        for (const card of this.exhaustChanged) {
            visit.add(card);
        }
        for (const card of audiences.viewedDeckCards) {
            visit.add(card);
        }
        for (const card of this.cachedDeckCards) {
            visit.add(card);
        }
        for (const card of this.cachedCaptives) {
            visit.add(card);
        }
        return visit;
    }

    /**
     * The cards in `game.allCards` order when one of them gets an entity id now, so the ids are taken in the order
     * `projectFull` (and the projection before 8c) takes them; in any order otherwise, since then no id is taken.
     */
    private inProjectionOrder(visit: Set<Card>): Iterable<Card> {
        let takesId = false;
        for (const card of visit) {
            const cached = this.cache.get(card);
            if (cached === undefined || this.dirty.has(card)) {
                const key = this.state.cardKey(card);
                if (!this.state.hasEntity(key) || (cached !== undefined && cached.key !== key)) {
                    takesId = true;
                    break;
                }
            }
        }
        if (!takesId) {
            return visit;
        }
        let missing = false;
        for (const card of visit) {
            if (!this.cardOrder.has(card)) {
                missing = true; // a token created since the order was taken
                break;
            }
        }
        if (missing) {
            this.rememberCardOrder(this.game.allCards);
        }
        return [...visit].sort((a, b) => this.cardOrder.get(a) - this.cardOrder.get(b));
    }

    private rememberCardOrder(cards: readonly Card[]): void {
        this.cardOrder.clear();
        cards.forEach((card, i) => this.cardOrder.set(card, i));
    }

    /**
     * An attack began or ended, or its attacker was replaced: its attacker and targets are read again, the ones before
     * and the ones now. Their stats change with no event naming them (Raid counts only while attacking, `isAttacking()`
     * reads the attack).
     */
    private markAttackChange(): void {
        const attack: Attack | null = this.game.currentAttack ?? null;
        if (attack === null && this.lastAttack === null) {
            return;
        }
        // an attack made during another (an ability's attack) ends before it, and both can end between two projections
        const cards: Card[] = [];
        for (let at: Attack | null = attack; at; at = at.previousAttack ?? null) {
            cards.push(at.attacker, ...at.getAllTargets());
        }
        // the same attack with the same cards: nothing began or ended, and its attacker was not replaced
        if (attack === this.lastAttack && cards.length === this.lastAttackCards.length && cards.every((card, i) => card === this.lastAttackCards[i])) {
            return;
        }
        for (const card of [...this.lastAttackCards, ...cards]) {
            this.dirty.add(card);
        }
        this.lastAttack = attack;
        this.lastAttackCards = cards;
    }

    /**
     * Marks dirty every card that holds or is held by a dirty card, now or at its last projection, until no more change:
     * an upgrade changes its unit's stats, and a unit that moves takes its upgrades and captives with it. Each card it
     * marks is added to `visit`.
     *
     * A clean cached card outside a capture zone holds what it held at its last projection: attaching and detaching
     * pass a zone hook or an event that names the card, which marks it. So the cards a dirty card held are found by
     * their cached parent (`childrenOf`). A captive is held by its captor only while the captor is in play
     * (`parentOf`), which can change with no event naming the captive, so every cached captive is checked against its
     * captor now as well.
     */
    private spreadDirtyToParentsAndChildren(visit: Set<Card>): void {
        if (this.dirty.size === 0) {
            return;
        }
        const work: Card[] = [...this.dirty];
        const mark = (card: Card): void => {
            if (!this.dirty.has(card)) {
                this.dirty.add(card);
                visit.add(card);
                work.push(card);
            }
        };
        let captivesChanged = true;
        while (captivesChanged) {
            while (work.length > 0) {
                const card = work.pop();
                const old = this.cache.get(card)?.parent ?? null;
                // a token removed from the game has no zone, and no parent now
                const inGame = card.zone != null;
                if (old !== null || (inGame && canHaveParent(card))) {
                    const parent = inGame ? parentOf(card)?.card ?? null : null;
                    if (parent !== null) {
                        mark(parent);
                    }
                    if (old !== null) {
                        mark(old);
                    }
                }
                const children = this.childrenOf.get(card);
                if (children !== undefined) {
                    for (const child of children) {
                        mark(child);
                    }
                }
            }
            captivesChanged = false;
            for (const captive of this.cachedCaptives) {
                if (this.dirty.has(captive) || captive.zone == null) {
                    continue;
                }
                const parent = parentOf(captive)?.card ?? null;
                if (parent !== null && this.dirty.has(parent)) {
                    mark(captive);
                    captivesChanged = true;
                }
            }
        }
    }

    private projectGame(seatOf: SeatOf): Entity {
        const game = this.game;
        const a: Attrs = {
            round: game.roundNumber,
            phase: game.currentPhase ?? PhaseName.Setup
        };

        const active = game.currentPhase === PhaseName.Action ? seatOf(game.actionPhaseActivePlayer) : null;
        if (active !== null) {
            a.active = active;
        }

        const initiative = seatOf(game.initiativePlayer);
        if (initiative !== null) {
            a.initiative = initiative;
        }
        a.initiativeTaken = game.isInitiativeClaimed;

        if (game.isEnded) {
            const winners = game.winnerNames.map((name) => seatOf(game.getPlayers().find((player) => player.name === name) ?? null));
            if (winners.some((seat) => seat === null)) {
                // not a draw: the result is left out (the file says `Incomplete`) and the error is counted
                if (!this.unmappedWinnerReported) {
                    this.unmappedWinnerReported = true;
                    this.reportError('game result', new Error(`a winner of [${game.winnerNames.join(', ')}] is no seat`));
                }
            } else {
                a.result = winners.length === 1 ? `p${winners[0]}` : 'draw';
            }
        }
        return { a };
    }

    /**
     * What `g` holds that needs the card entities' ids or the action window: whether the last action was a pass, the
     * attack being resolved, and the plan and blast counters of a format that has them. Added in registry order.
     */
    private addTurnState(g: Entity, seatOf: SeatOf, idOf: (card: Card) => number | undefined): void {
        const game = this.game;
        if (game.currentPhase === PhaseName.Action && game.currentActionWindow?.previousPlayerPassed === true) {
            const passed = seatOf(game.actionPhaseActivePlayer?.opponent ?? null);
            if (passed !== null) {
                g.a.lastPass = passed;
            }
        }
        const attack = game.currentAttack ?? null;
        // an attacker that has left play is no longer attacking, though the engine is still resolving what it began
        if (attack !== null && EnumHelpers.isArena(attack.attacker.zoneName)) {
            const attacker = idOf(attack.attacker);
            if (attacker !== undefined) {
                g.a.attacker = attacker;
            }
            const targets = attack.getAllTargets();
            const defender = targets.length > 0 ? idOf(targets[0]) : undefined;
            if (defender !== undefined) {
                g.a.defender = defender;
            }
        }
        if (game.format === SwuGameFormat.FauxSuns) {
            const plan = seatOf(game.planCounterClaimedByPlayer);
            if (plan !== null) {
                g.a.plan = plan;
            }
            const blast = seatOf(game.blastCounterClaimedByPlayer);
            if (blast !== null) {
                g.a.blast = blast;
            }
        }
    }

    /** The seat's deck as card ids, top first (`deckOrder`, W-69). Only a `full` file keeps it: the redactor drops it. */
    private deckOrderOf(player: Player): string[] {
        const deck = player.drawDeck;
        const last = this.deckOrders.get(player);
        if (last !== undefined && sameCards(last.cards, deck)) {
            return last.ids;
        }
        const ids = deck.map((card) => cardIdOf(card));
        this.deckOrders.set(player, { cards: [...deck], ids });
        return ids;
    }

    private projectSeat(player: Player | undefined): Entity {
        const a: Attrs = {};
        if (player) {
            a.deckCount = player.drawDeck.length;
            a.handCount = player.hand.length;
            if (player.creditTokenCount > 0) {
                a.credits = player.creditTokenCount;
            }
            if (player.hasTheForce) {
                a.force = true;
            }
            a.deckOrder = this.deckOrderOf(player);
        }
        return { a };
    }
}

/**
 * The SWU-PGN zones of the arenas and the base zone: the cards every ongoing-effect change makes the projection read
 * again. A card anywhere else (in hand, discard, the resource row, a capture zone or set aside) is read again on such a
 * change only when an ongoing effect applies to it, now or when it was last read: without one it has its printed
 * traits and keywords and is not blank, and those do not change while it stays where it is (an effect such as Clone's
 * printed-attribute override takes hold as the card enters play, which marks it).
 */
const inPlayZones: ReadonlySet<string> = new Set(['ground', 'space', 'base']);

/** The entities every board has. */
const seatAndGameIds = ['g', 'p1', 'p2'];

/** The same cards in the same order. */
function sameCards(a: readonly Card[], b: readonly Card[]): boolean {
    if (a.length !== b.length) {
        return false;
    }
    for (let i = 0; i < a.length; i++) {
        if (a[i] !== b[i]) {
            return false;
        }
    }
    return true;
}

/** In an arena (an upgrade, a pilot, a token on a unit) or a capture zone: a card another card can hold. */
function canHaveParent(card: Card): boolean {
    return EnumHelpers.isArena(card.zoneName) || card.zoneName === ZoneName.Capture;
}

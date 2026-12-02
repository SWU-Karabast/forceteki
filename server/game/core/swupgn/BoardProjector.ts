import type { Attrs, Board, Entity } from '@swupgn/format';
import type { Attack } from '../attack/Attack';
import type { Card } from '../card/Card';
import type { Game } from '../Game';
import type { Player } from '../Player';
import { PhaseName, SwuGameFormat, ZoneName } from '../Constants';
import { EnumHelpers } from '../utils/EnumHelpers';
import type { AudienceTracker, LookFilter } from './AudienceTracker';
import type { SwuPgnWriterState } from './SwuPgnWriterState';
import type { ICardAudiences, SeatOf } from './projectCards';
import { assignPlaces, cardAudience, parentOf, projectCardEntity, projectCards, projectedCardId, seatAmong, zoneOfEntity } from './projectCards';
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
    readonly entity: Entity;

    /** The card that held it then: when either changes, so may the other. */
    readonly parent: Card | null;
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
 * - it was marked dirty (it changed zone, it was shown, it was exhausted or readied, its ability limit changed, or a
 *   resolved event named it), or it holds or is held by such a card, now or at its last projection,
 * - it is a deck card someone is looking at (its key and entity id change only when it enters a deck, which marks it,
 *   or on a rollback or baseline restart, which invalidate the cache),
 * - it is in play and the ongoing-effect engine changed what it applies since the last projection,
 * - the cache was invalidated: then every card is.
 * A phase or round change reads no card by itself: what it changes is marked where it changes (readying, limit resets,
 * effects ending). A clean cached card's zone is not read again: a zone change passes the zone hook, which marks it.
 *
 * `g`, `p1`, `p2` and the effect entities are re-projected every time (they are cheap); one equal to its last
 * projection keeps that object, so the diff skips it.
 *
 * Only the cards that have entities, and the marked ones, are visited (`cardsToVisit`): a deck card nobody sees is
 * never touched. A projection that reads every card walks `game.allCards` and rebuilds the cache. `lastChanged` names
 * the entities written anew or removed since the board the writer last committed, so it diffs only those.
 */
export class BoardProjector {
    private readonly cache = new Map<Card, ICachedCard>();
    private readonly dirty = new Set<Card>();

    /** Each seat's deck as it was last read, and the `deckOrder` written for it: a deck that did not change keeps its array. */
    private readonly deckOrders = new Map<Player, { cards: readonly Card[]; ids: string[] }>();
    private rereadAll = true;
    private lastEffectChange = -1;
    private lastAttack: Attack | null = null;
    private lastAttackCards: readonly Card[] = [];
    private readonly reread = new Set<Card>();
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

    /** The card's entity may have changed: read it at the next projection. */
    public markDirty(card: Card): void {
        this.dirty.add(card);
    }

    /** The card's ability limit changed: read it, and the effect entities, at the next projection. */
    public markLimitChanged(card: Card): void {
        this.dirty.add(card);
        this.limitChanged = true;
    }

    /** Forgets every cached entity: the next projection reads every card. */
    public invalidate(): void {
        this.cache.clear();
        this.changed = null;
        this.committed = false;
        this.dirty.clear();
        this.rereadAll = true;
        this.lastAlwaysProjected.clear();
        this.lastEffectSources.clear();
        this.lastEffectIds = [];
    }

    /** `ending` selects the looks that end with this board: their deck cards are left out. */
    public project(ending: LookFilter | null = null): Board {
        const players = this.game.getPlayers();
        const seatOf: SeatOf = (player) => seatAmong(players, player);
        const abilityUsesOfCard = (card: Card) => abilityUsesOf(card, players);
        const audiences = this.cardAudiences(ending);

        const effectChange = this.game.ongoingEffectEngine.changeCount;
        const all = this.rereadAll;
        const effectsChanged = effectChange !== this.lastEffectChange;
        this.markAttackChange();

        const entities = this.seatAndGameEntities(players, seatOf);
        if (this.committed) {
            this.changed = new Set<string>();
            this.committed = false;
        }
        if (all) {
            this.changed = null;
        }
        const changed = this.changed;
        this.reread.clear();
        // a card entity that appeared, went or took a new id changes the effect entities that name it
        let cardEntitiesChanged = all;
        let cards: Iterable<Card>;
        if (all) {
            // every card is read and the cache rebuilt, so an entry for a card no longer in the game does not linger
            this.cache.clear();
            const allCards = this.game.allCards;
            this.rememberCardOrder(allCards);
            cards = allCards;
        } else {
            const visit = this.cardsToVisit(audiences);
            this.spreadDirtyToParentsAndChildren(visit);
            cards = this.inProjectionOrder(visit);
        }

        let visited = 0;
        for (const card of cards) {
            visited++;
            const cached = this.cache.get(card);
            // a clean cached card keeps its zone, key and id: a zone change passes the zone hook, a deck entry the deck
            // hook (both mark it), and a rollback or baseline restart invalidates the cache; so its zone is not read again
            if (
                !all && cached !== undefined && cached.zone !== 'deck' && !this.dirty.has(card) &&
                !(effectsChanged && inPlayZones.has(cached.zone))
            ) {
                entities[cached.idKey] = cached.entity;
                if (countSwuPgnWriterStats) {
                    swuPgnWriterStats.cardsReused++;
                }
                continue;
            }
            const zone = zoneOfEntity(card, audiences);
            if (zone === null) {
                if (cached !== undefined) {
                    this.cache.delete(card);
                    changed?.add(cached.idKey);
                    cardEntitiesChanged = true;
                }
                continue;
            }
            const key = this.state.cardKey(card);
            const parent = parentOf(card);
            // projected before its own id is taken, as `projectCards` does, so a new parent's id comes first in both paths
            const entity = projectCardEntity(card, zone, this.state, seatOf, abilityUsesOfCard, audiences, parent);
            const id = this.state.entityIdFor(key);
            const idKey = cached !== undefined && cached.id === id ? cached.idKey : String(id);
            if (cached === undefined || cached.id !== id) {
                cardEntitiesChanged = true;
                if (cached !== undefined) {
                    changed?.add(cached.idKey);
                }
            }
            changed?.add(idKey);
            this.cache.set(card, { key, id, idKey, zone, entity, parent: parent?.card ?? null });
            this.reread.add(card);
            entities[idKey] = entity;
            if (countSwuPgnWriterStats) {
                swuPgnWriterStats.cardsRead++;
            }
        }

        // places are read from the engine's zones on every projection: a card that leaves a zone moves the cards after
        // it, and the resource row is reordered, without any of those cards being marked
        assignPlaces(this.cache.keys(), (card) => this.cache.get(card)?.entity, (card, entity, pos) => {
            if (this.reread.has(card)) {
                // read anew on this pass, so no earlier board holds this object
                entity.a.pos = pos;
                return;
            }
            const cached = this.cache.get(card);
            if (cached === undefined) {
                return;
            }
            const moved: Entity = { ...entity, a: { ...entity.a, pos } };
            this.cache.set(card, { ...cached, entity: moved });
            entities[cached.idKey] = moved;
            changed?.add(cached.idKey);
        });

        this.addTurnState(entities.g, seatOf, (card) => this.cache.get(card)?.id);

        this.dirty.clear();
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
        this.keepUnchangedAlwaysProjected(entities, ['g', 'p1', 'p2', ...effectIds], changed);
        return { seq: null, entities };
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
    private keepUnchangedAlwaysProjected(entities: Board['entities'], ids: readonly string[], changed: Set<string> | null): void {
        const now = new Map<string, Entity>();
        for (const id of ids) {
            const last = this.lastAlwaysProjected.get(id);
            if (last !== undefined && sameValue(last, entities[id])) {
                entities[id] = last;
            } else {
                changed?.add(id);
            }
            now.set(id, entities[id]);
        }
        for (const id of this.lastAlwaysProjected.keys()) {
            if (!now.has(id)) {
                changed?.add(id);
            }
        }
        this.lastAlwaysProjected = now;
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
        return {
            audienceFor: (card, zone, owner) => this.audiences.audienceFor(card, zone, owner),
            viewedDeckCards: new Set(this.audiences.viewedDeckCards(ending))
        };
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
     * The cards a projection that reuses entities must visit: every card with an entity (it may lose it, or have
     * changed), every card marked dirty (it may have gained one: it entered a zone or was shown), and the deck cards
     * someone is looking at. A deck card with no entity is not visited: it can gain one only by leaving the deck, or by
     * being looked at, both of which mark it.
     */
    private cardsToVisit(audiences: ICardAudiences): Set<Card> {
        const visit = this.visit;
        visit.clear();
        for (const card of this.cache.keys()) {
            visit.add(card);
        }
        for (const card of this.dirty) {
            visit.add(card);
        }
        for (const card of audiences.viewedDeckCards) {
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
     * An attack began or ended: its attacker and targets are read again. Their stats change with no event naming them
     * (Raid counts only while attacking, `isAttacking()` reads the attack).
     */
    private markAttackChange(): void {
        const attack: Attack | null = this.game.currentAttack ?? null;
        if (attack === this.lastAttack) {
            return;
        }
        const cards: Card[] = attack ? [attack.attacker, ...attack.getAllTargets()] : [];
        for (const card of [...this.lastAttackCards, ...cards]) {
            this.dirty.add(card);
        }
        this.lastAttack = attack;
        this.lastAttackCards = cards;
    }

    /**
     * Marks dirty every card that holds or is held by a dirty card, now or at its last projection, until no more change:
     * an upgrade changes its unit's stats, and a unit that moves takes its upgrades and captives with it.
     */
    private spreadDirtyToParentsAndChildren(visit: Set<Card>): void {
        if (this.dirty.size === 0) {
            return;
        }
        // a card that holds or is held by another is in play or captured, so it has an entity or was marked: it is visited
        let grew = true;
        while (grew) {
            grew = false;
            for (const card of visit) {
                const cached = this.cache.get(card);
                const old = cached?.parent ?? null;
                if (cached !== undefined && cached.zone !== 'captured' && !this.dirty.has(card)) {
                    // a clean card outside a capture zone holds what it held at its last projection: attaching and
                    // detaching pass a zone hook or an event that names the card, which marks it. A captive is held by
                    // its captor only while the captor is in play (`parentOf`), which can change with no event naming
                    // the captive, so a captive is checked below
                    if (old !== null && this.dirty.has(old)) {
                        this.dirty.add(card);
                        grew = true;
                    }
                    continue;
                }
                // a token removed from the game has no zone, and no parent now
                const inGame = card.zone != null;
                if (old === null && (!inGame || !canHaveParent(card))) {
                    continue;
                }
                const parent = inGame ? parentOf(card)?.card ?? null : null;
                if (this.dirty.has(card)) {
                    for (const holder of [parent, old]) {
                        if (holder !== null && !this.dirty.has(holder)) {
                            this.dirty.add(holder);
                            grew = true;
                            visit.add(holder); // a Set visits what is added while it is iterated
                        }
                    }
                } else if ((parent !== null && this.dirty.has(parent)) || (old !== null && this.dirty.has(old))) {
                    this.dirty.add(card);
                    grew = true;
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
        if (last !== undefined && last.cards.length === deck.length && last.cards.every((card, i) => card === deck[i])) {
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
 * The SWU-PGN zones of the arenas and the base zone: the cards an ongoing-effect change makes the projection read again.
 * This assumes that what `attributesOf` writes for a card in hand, discard, the resource row, a capture zone or set
 * aside (identity only: kind, aspects, cost, name, exhausted for a resource) does not change with ongoing effects while
 * the card stays there (an effect such as Clone's printed-attribute override takes hold as the card enters play, which
 * marks it). The full-suite oracle found no exception. Should one appear, widen this, or the cache keeps the old value.
 */
const inPlayZones: ReadonlySet<string> = new Set(['ground', 'space', 'base']);

/** In an arena (an upgrade, a pilot, a token on a unit) or a capture zone: a card another card can hold. */
function canHaveParent(card: Card): boolean {
    return EnumHelpers.isArena(card.zoneName) || card.zoneName === ZoneName.Capture;
}

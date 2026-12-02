import type { Attrs, AttrValue, Audience, Entity, Seat } from '@swupgn/format';
import type { Card } from '../card/Card';
import type { Game } from '../Game';
import type { Player } from '../Player';
import type { Zone } from '../../Interfaces';
import { EffectName, KeywordName, ZoneName } from '../Constants';
import { Contract } from '../utils/Contract';
import { EnumHelpers } from '../utils/EnumHelpers';
import { cardIdOf } from './SwuPgnCardIds';
import type { SwuPgnWriterState } from './SwuPgnWriterState';

/**
 * The SWU-PGN zone for each engine zone; null for a zone that holds no entities here.
 * A Record, so a new engine zone fails to compile until it is mapped.
 */
const zoneNameOf: Record<ZoneName, string | null> = {
    [ZoneName.Base]: 'base',
    [ZoneName.Capture]: 'captured',
    [ZoneName.Deck]: 'deck', // only a temporary entity: a deck card someone is looking at (W-24)
    [ZoneName.Discard]: 'discard',
    [ZoneName.GroundArena]: 'ground',
    [ZoneName.Hand]: 'hand',
    [ZoneName.OutsideTheGame]: 'setAside',
    [ZoneName.Resource]: 'resource',
    [ZoneName.SpaceArena]: 'space',
};

/** The SWU-PGN zone name of an engine zone, or null for a zone that holds no entities. */
export function swuPgnZoneOf(zoneName: ZoneName): string | null {
    return zoneNameOf[zoneName] ?? null;
}

export type SeatOf = (player: Player) => Seat | null;

/** A card's `abilityUses`, or undefined when it has none. */
export type AbilityUsesOf = (card: Card) => AttrValue[] | undefined;

/** Who knows each card on this board, and which deck cards are temporary entities (from the AudienceTracker). */
export interface ICardAudiences {

    /** `owner` is the card owner's seat, which the caller has already resolved. */
    audienceFor(card: Card, zone: string, owner: Seat): Audience;
    readonly viewedDeckCards: ReadonlySet<Card>;
}

/** The player's seat: the first player is seat 1, the second seat 2; null for anyone else. */
export function seatIn(game: Game, player: Player | null): Seat | null {
    return seatAmong(game.getPlayers(), player);
}

/** `seatIn` over a player list read once: a projection resolves the seats once, not once per card. */
export function seatAmong(players: readonly Player[], player: Player | null): Seat | null {
    if (player == null) {
        return null;
    }
    return player === players[0] ? 1 : player === players[1] ? 2 : null;
}

/** Adds one entity per tracked card and token to `entities`, keyed by entity id. */
export function projectCards(
    cards: readonly Card[],
    state: SwuPgnWriterState,
    seatOf: SeatOf,
    abilityUsesOf: AbilityUsesOf,
    audiences: ICardAudiences,
    entities: Record<string, Entity>
): void {
    for (const card of cards) {
        const zone = zoneOfEntity(card, audiences);
        if (zone !== null) {
            entities[String(idOf(card, state))] = projectCardEntity(card, zone, state, seatOf, abilityUsesOf, audiences);
        }
    }
}

/**
 * One card's entity in `zone` (what `zoneOfEntity` gave), its `abilityUses` included. `parent` is `parentOf(card)`,
 * when the caller has already read it.
 */
export function projectCardEntity(
    card: Card,
    zone: string,
    state: SwuPgnWriterState,
    seatOf: SeatOf,
    abilityUsesOf: AbilityUsesOf,
    audiences: ICardAudiences,
    parent: ICardParent | null = parentOf(card)
): Entity {
    const entity = projectCard(card, zone, state, seatOf, audiences, parent);
    const uses = abilityUsesOf(card);
    if (uses !== undefined) {
        entity.a.abilityUses = uses;
    }
    return entity;
}

const zoneCodes: ReadonlyMap<string, number> = new Map(
    ['deck', 'hand', 'resource', 'ground', 'space', 'discard', 'base', 'captured', 'setAside'].map((name, i) => [name, i + 1])
);

/** Reused by `assignPlaces`: it runs on every projection, so it allocates nothing of its own. */
const placeZones = new Set<Zone>();
const placeCounters = new Map<number, number>();

/**
 * Gives every card entity its place (`pos`, SPEC §7.3, W-68): its index among the entities that share its zone, its seat
 * and its parent, in the order the engine holds its zone's cards. A pile counts from the bottom, so the cards of a deck
 * someone is looking at, which the engine holds top first, are counted from the far end.
 *
 * `cards` are the cards that may have an entity on this board and `entityOf` gives it. `place` is called for each
 * entity whose `pos` is not its place.
 */
export function assignPlaces(
    cards: Iterable<Card>,
    entityOf: (card: Card) => Entity | undefined,
    place: (card: Card, entity: Entity, pos: number) => void
): void {
    placeZones.clear();
    placeCounters.clear();
    for (const card of cards) {
        if (card.zone !== null && entityOf(card) !== undefined) {
            placeZones.add(card.zone);
        }
    }
    for (const zone of placeZones) {
        assignZonePlaces(zone, zone.cards, entityOf, place, placeCounters);
    }
}

/**
 * `assignPlaces` for the cards one engine zone holds (`held`, its `cards` as the caller read them). `counters` holds
 * how many entities of each group were counted so far, by a number that names the group, and is counted on: empty, it
 * holds the zone's own groups afterwards. Returns how many of the zone's cards have an entity.
 */
export function assignZonePlaces(
    zone: Zone,
    held: readonly Card[],
    entityOf: (card: Card) => Entity | undefined,
    place: (card: Card, entity: Entity, pos: number) => void,
    counters: Map<number, number>
): number {
    const fromTheEnd = zone.name === ZoneName.Deck;
    let found = 0;
    for (let i = 0; i < held.length; i++) {
        const card = held[fromTheEnd ? held.length - 1 - i : i];
        const entity = entityOf(card);
        if (entity === undefined) {
            continue;
        }
        found++;
        // the group of SPEC §7.3: the same zone, seat (controller, or owner) and parent
        const parent = typeof entity.parent === 'number' ? entity.parent : 0;
        const group = ((parent * 16) + (zoneCodes.get(entity.zone ?? '') ?? 0)) * 4 + (entity.controller ?? entity.owner ?? 0);
        const pos = counters.get(group) ?? 0;
        counters.set(group, pos + 1);
        if (entity.a.pos !== pos) {
            place(card, entity, pos);
        }
    }
    return found;
}

/** The card's entity id when `entities` (a board `projectCards` filled) holds it; undefined otherwise, and no id is assigned. */
export function projectedCardId(card: Card, state: SwuPgnWriterState, entities: Record<string, Entity>): number | undefined {
    const key = state.cardKey(card);
    if (!state.hasEntity(key)) {
        return undefined;
    }
    const id = state.entityIdFor(key);
    return String(id) in entities ? id : undefined;
}

/** The audience of the card's identity: its entity's `to`, or its owner alone for a card with no entity (in a deck). */
export function cardAudience(card: Card, seatOf: SeatOf, audiences: ICardAudiences): Audience {
    const zone = zoneOfEntity(card, audiences);
    const owner = seat(card.owner, seatOf);
    return zone === null ? [owner] : audiences.audienceFor(card, zone, owner);
}

function idOf(card: Card, state: SwuPgnWriterState): number {
    return state.entityIdFor(state.cardKey(card));
}

/** The entity's zone, or null when the card has no entity. */
export function zoneOfEntity(card: Card, audiences: ICardAudiences): string | null {
    if (card.zone == null) {
        return null; // a token removed from the game
    }
    if (card.isForceToken() || card.isCreditToken()) {
        return null; // seat attributes, not entities
    }
    if (card.isToken() && card.zoneName === ZoneName.OutsideTheGame) {
        return null; // a token that left play (W-25)
    }
    if (card.zoneName === ZoneName.Deck && !audiences.viewedDeckCards.has(card)) {
        return null; // a deck card nobody is looking at is only the seat's deckCount
    }
    return zoneNameOf[card.zoneName];
}

function seat(player: Player, seatOf: SeatOf): Seat {
    const result = seatOf(player);
    Contract.assertNotNullLike(result, `SWU-PGN: player ${player.name} has no seat`);
    return result;
}

function projectCard(card: Card, zone: string, state: SwuPgnWriterState, seatOf: SeatOf, audiences: ICardAudiences, parent: ICardParent | null): Entity {
    const owner = seat(card.owner, seatOf);
    const entity: Entity = { zone, owner, a: {} };

    // a captured card is held by the captor but stays its owner's (W-29: controller absent)
    const controller = card.zoneName === ZoneName.Capture ? owner : seat(card.controller, seatOf);
    if (controller !== owner) {
        entity.controller = controller;
    }

    if (parent) {
        entity.parent = idOf(parent.card, state);
        entity.rel = parent.rel;
    }

    entity.card = cardIdOf(card);
    entity.to = audiences.audienceFor(card, zone, owner);
    entity.a = attributesOf(card);
    return entity;
}

/** The card that holds another on the board, and how. */
export interface ICardParent {
    readonly card: Card;
    readonly rel: 'attached' | 'pilot' | 'captured';
}

/** The card that holds this one on the board (W-28), and how; null for a card that no card holds. */
export function parentOf(card: Card): ICardParent | null {
    const zone = card.zone;
    if (zone.name === ZoneName.Capture) {
        // a captor that has left play rescues its captives (CR: immediately), but the engine does so in a later event
        // window: until then the captive is held by no card, since a parent must be in an arena or the base zone (W-28)
        const captor = zone.captor;
        return EnumHelpers.isArena(captor.zoneName) || captor.zoneName === ZoneName.Base ? { card: captor, rel: 'captured' } : null;
    }
    if (card.canBeInPlay() && card.isInPlay() && card.isAttached()) {
        // a pilot is a unit or leader attached to a vehicle (NonLeaderUnitUpgrade, LeaderUpgrade)
        return { card: card.parentCard, rel: EnumHelpers.isUnitUpgrade(card.type) ? 'pilot' : 'attached' };
    }
    return null;
}

function isLeaderCard(card: Card): boolean {
    // not card.isLeader(): a vehicle piloted by a leader answers true to that
    return card.isDeployableLeader() || card.isDoubleSidedLeader();
}

/** What the card is now (SPEC §7.3 Kinds). */
function kindOf(card: Card): string {
    if (card.isToken()) {
        return 'token';
    }
    if (isLeaderCard(card)) {
        return 'leader';
    }
    if (card.isBase()) {
        return 'base';
    }
    if (card.isEvent()) {
        return 'event';
    }
    if (card.isUpgrade()) {
        return 'upgrade'; // also a unit attached as a pilot
    }
    if (card.isUnit()) {
        return 'unit';
    }
    Contract.fail(`SWU-PGN: cannot classify card ${card.internalName} of type ${card.type}`);
}

/**
 * The card's attributes, each only on the entities the registry's `on` names: `unit` is a unit in an arena
 * (a deployed leader and a token unit included, an attached pilot not), `upgrade` an attached upgrade,
 * `leader` a leader card in any zone, `base` a base, `resource` a card in the resource row, `card` any of them.
 * A card in hand, discard, a capture zone or set aside carries its identity attributes (`kind`, `aspects`, `cost`,
 * `name`), its traits, the keywords that work where it is and `blank`: the engine holds no other state for it there.
 * Zone checks guard the accessors that throw outside their zones.
 */
function attributesOf(card: Card): Attrs {
    // `pos` is written here to hold its canonical place among the keys; `assignPlaces` gives it its value
    const a: Attrs = { kind: kindOf(card), pos: 0 };

    const isResource = card.zoneName === ZoneName.Resource;
    const isLeader = isLeaderCard(card);
    const isUnit = EnumHelpers.isArena(card.zoneName) && card.isUnit();
    const isUpgrade = card.canBeInPlay() && card.isInPlay() && card.isAttached() && !isLeader;

    // an attached pilot, leader or not, has no ready state in the engine (UnitProperties.updateStateOnAttach)
    if ((isResource || isUnit || (isLeader && card.zoneName === ZoneName.Base)) && card.canBeExhausted()) {
        a.exhausted = card.exhausted;
    }

    if (isUnit && card.isUnit()) {
        a.damage = card.damage;
        a.power = card.getPower();
        a.hp = card.getHp();
        const keywords = keywordsOf(card, null);
        if (keywords.length > 0) {
            a.keywords = keywords;
        }
    } else if (card.isBase()) {
        a.damage = card.damage;
        a.hp = card.getHp();
    } else if (card.canBeInPlay() && card.isInPlay() && card.isAttached()) {
        // on an attached card, power and hp are what it gives its host, not a total (registry rows `power`, `hp`)
        const power: unknown = card.printedUpgradePower;
        const hp: unknown = card.printedUpgradeHp;
        if (typeof power === 'number' && typeof hp === 'number') {
            a.power = power;
            a.hp = hp;
        }
    }

    if (!isUnit) {
        // a card that is not a unit in play carries only the keywords that work where it is (registry row `keywords`)
        const working = keywordsOutsidePlay.get(card.zoneName);
        if (working !== undefined && (card.printedKeywords.length > 0 || card.hasOngoingEffect(EffectName.GainKeyword))) {
            const keywords = keywordsOf(card, working);
            if (keywords.length > 0) {
                a.keywords = keywords;
            }
        }
    }

    const traits = [...card.traits].sort();
    if (traits.length > 0) {
        a.traits = traits;
    }

    const aspects = card.aspects;
    if (aspects.length > 0) {
        a.aspects = [...aspects];
    }
    if (card.hasCost()) {
        a.cost = card.printedCost;
    }

    const name = displayName(card.title, card.subtitle);
    if (name !== displayName(card.printedTitle, card.printedSubtitle)) {
        a.name = name;
    }

    // whatever card an effect blanks, in play or not (registry row `blank`)
    if (card.isFullyBlanked()) {
        a.blank = true;
    }
    if (isUnit && card.isUnit()) {
        if (card.isLeaderUnit() && !isLeader) {
            a.leaderUnit = true;
        }
        if (card.isClonedUnit) {
            const copied = card.getOngoingEffectValues<Card>(EffectName.CloneUnit)[0];
            if (copied) {
                a.copyOf = cardIdOf(copied);
            }
        }
    }

    if (card.isDeployableLeader()) {
        a.deployed = card.deployed;
        a.epicActionUsed = card.epicActionSpent;
    }
    // No double-sided leader in the engine has an Epic Action (`DoubleSidedLeaderCard` carries no epic action or
    // deploy code), so it gets no `epicActionUsed`: add it here if a double-sided leader with an Epic Action ships.
    if (card.isDoubleSidedLeader()) {
        a.onStartingSide = card.onStartingSide;
    }

    if (card.isBase()) {
        if (card.hasEpicAction) {
            a.epicActionUsed = card.epicActionSpent;
        }
        a.defeated = card.defeated || card.damage >= card.getHp();
    }
    return a;
}

/**
 * The keywords that work on a card that is not a unit in play, by the zone it is in. They are the keywords about
 * playing the card, in the two zones a card is ordinarily played from: Piloting plays it from a hand (CR 7.5.17),
 * Smuggle and Plot from the resource row (CR 7.5.14, 7.5.19), and Exploit applies while it is played from either
 * (CR 7.5.16). Every other keyword works only on a unit in play, and no keyword is written in any other zone.
 */
const keywordsOutsidePlay: ReadonlyMap<ZoneName, ReadonlySet<KeywordName>> = new Map<ZoneName, ReadonlySet<KeywordName>>([
    [ZoneName.Hand, new Set([KeywordName.Piloting, KeywordName.Exploit])],
    [ZoneName.Resource, new Set([KeywordName.Smuggle, KeywordName.Plot, KeywordName.Exploit])],
]);

/**
 * The card's `keywords` value: `only` keeps the keywords named in it, null keeps all.
 * `card.keywords` is already stacked as CR 7.5.4 says (`KeywordHelpers.dedupeKeywords`): numbered ones once with their
 * sum, cost and dash ones once per instance, others once. The registry's `keywords` row asks for exactly that.
 */
function keywordsOf(card: Card, only: ReadonlySet<KeywordName> | null): string[] {
    const keywords: string[] = [];
    for (const keyword of card.keywords) {
        if (only === null || only.has(keyword.name)) {
            keywords.push(keyword.hasNumericValue() ? `${keyword.name} ${keyword.value}` : keyword.name);
        }
    }
    return keywords.sort();
}

/** The CARDS line form of a name: `Title, Subtitle`. */
function displayName(title: string, subtitle: string | null | undefined): string {
    return subtitle ? `${title}, ${subtitle}` : title;
}

import type { Arena, Aspect, CardType, KeywordName, Trait, ZoneName } from '../Constants';
import type { Attack } from '../attack/Attack';
import type { Card } from '../card/Card';
import type { Player } from '../Player';
import type { NumericKeywordName, Zone } from '../../Interfaces';
import type { ICardReference } from './CardRef';

/** A keyword a card has, as plain data. `value` is set for the numeric keywords (Raid, Restore, …). */
export interface ICardKeyword {
    readonly name: KeywordName;
    readonly value: number | null;
}

/** A view of a card, as other code holds one: through the reference to the copy it describes. */
export interface ICardView {
    readonly ref: ICardReference;
}

/**
 * Something that names one copy of a card, for the members that compare copies (`is`, `isAttachedTo`,
 * …): a reference, a view, which names the copy it describes, or a card, which names its current copy.
 *
 * LKI migration, temporary: a live {@link Card} is accepted while card code can still hold one, as the
 * card state getter accepts one. It goes with the getter's card overloads, once no channel hands card code
 * a card (D-40), not with phase 4; see "Coming next" in long-term-project-docs/lki-migration-guide.md.
 * Final form, roughly: `export type CardCopy = ICardReference | ICardView;`.
 */
export type CardCopy = ICardReference | ICardView | Card;

/** The comparisons every view has: whether it describes the same copy of a card as something else. */
export interface ICopyComparison {

    /**
     * Whether this describes the same copy of a card as `other`, which a card's own `===` compared
     * before views. A card that left play and returned, or moved into a hidden zone, is a new copy
     * (SWU 8.5.4), so it is not the copy a reference from before then names. `null` and `undefined`
     * name no copy, and answer false.
     */
    is(other: CardCopy | null | undefined): boolean;

    /** Whether this describes the same copy as any of `others`, as {@link is} answers for each. */
    isOneOf(others: Iterable<CardCopy>): boolean;
}

// =================================================================================================
// Characteristics, shared by both views. Card code reaches these through a view, never through these
// types directly.

/** The characteristics every card has that are plain values. A record holds each of them. */
export interface ICardCharacteristicValues {
    readonly title: string;
    readonly subtitle: string | null;
    readonly type: CardType;
    readonly controller: Player;
    readonly owner: Player;
    readonly traits: ReadonlySet<Trait>;
    readonly aspects: readonly Aspect[];
    readonly keywords: readonly ICardKeyword[];
    readonly unique: boolean;

    /**
     * The arena the card was in at the view's moment, or `null` if it was in neither. On the last-known
     * view of a card that left play, that is the arena it left from, which makes this the location to
     * use for "in the same arena". A unit that was in play always has one: after `wasInPlay()` it is
     * never `null`.
     */
    readonly arena: Arena | null;
}

/** The characteristics every card has, with the questions about them. */
export interface ICardCharacteristics extends ICardCharacteristicValues, ICopyComparison {

    /** Reference to the copy this view describes. */
    readonly ref: ICardReference;

    /**
     * Whether the card has a cost, which narrows to `cost` and `printedCost`. Bases, and leaders that
     * never deploy as a unit, have none. Units and upgrades always have one, so their views have `cost`
     * without asking.
     */
    hasCost(): this is ICostCharacteristics;

    /** Narrows to a card with a cost, failing if this has none. */
    asCosted(): this & ICostCharacteristics;

    hasSomeTrait(traits: Trait | readonly Trait[] | ReadonlySet<Trait>): boolean;
    hasEveryTrait(traits: readonly Trait[] | ReadonlySet<Trait>): boolean;
    hasSomeAspect(aspects: Aspect | readonly Aspect[] | ReadonlySet<Aspect>): boolean;
    hasEveryAspect(aspects: readonly Aspect[] | ReadonlySet<Aspect>): boolean;
    hasSomeKeyword(keywords: KeywordName | readonly KeywordName[] | ReadonlySet<KeywordName>): boolean;

    /** Total of a numeric keyword's values (Raid 2 and Raid 1 make 3), or `null` if the card has none. */
    getNumericKeywordTotal(keywordName: NumericKeywordName): number | null;

    // ----- kind checks that do not narrow (the narrowing ones are declared on each view, with its types)

    canBeInPlay(): boolean;
    isLeader(): boolean;
    isToken(): boolean;
    isCreditToken(): boolean;
    isForceToken(): boolean;
}

/** What a card with a cost holds. */
export interface ICostCharacteristics {
    readonly cost: number;
    readonly printedCost: number;
}

/** What a card with a ready or exhausted state holds: a unit in play, a leader, or any card in the resource zone. */
export interface IExhaustableCharacteristics {
    readonly exhausted: boolean;
}

/** What a card that takes damage holds: a unit in play, or a base. */
export interface IDamageableCharacteristics {
    readonly damage: number;
    readonly hp: number;
    readonly remainingHp: number;
}

/** What a base holds. */
export interface IBaseCharacteristics {
    readonly upgrades: readonly ICardReference[];

    /** References to the units the card is guarding; see {@link IUnitInPlayCharacteristics.capturedUnits}. */
    readonly capturedUnits: readonly ICardReference[];
    isUpgraded(): boolean;
}

/** What a unit card holds, whether or not it is in play. */
export interface IUnitCharacteristics extends ICostCharacteristics {

    /** The unit's printed power. For its power with modifiers, narrow with the in-play guard first. */
    readonly printedPower: number;
    readonly printedHp: number;
    readonly defaultArena: Arena;
}

/**
 * What only a unit in play holds, at the view's moment. Reached by narrowing with each view's in-play
 * guard, which keeps `power` and `printedPower` distinct concepts (D-27, SC-17).
 */
export interface IUnitInPlayCharacteristics {

    /** Power including all modifiers in effect at the view's moment. */
    readonly power: number;
    readonly hp: number;
    readonly damage: number;
    readonly remainingHp: number;
    readonly exhausted: boolean;
    readonly upgrades: readonly ICardReference[];

    /**
     * References to the units the card is guarding. On a view backed by a record each names the
     * identity the unit had in captivity, which its rescue replaces with a new one when the guard
     * leaves play, so these are for counting and comparing; reading one through the getter fails as
     * an orphaned reference.
     */
    readonly capturedUnits: readonly ICardReference[];
    isUpgraded(): boolean;
    hasShield(): boolean;
    hasExperience(): boolean;
    hasWeakness(): boolean;
}

/** What an upgrade holds, whether or not it is attached. */
export interface IUpgradeCharacteristics extends ICostCharacteristics {
    readonly printedUpgradePower: number;
    readonly printedUpgradeHp: number;
}

/**
 * What only an upgrade in play holds: the card it is attached to, at the view's moment. An upgrade in
 * play is always attached. Reached by narrowing with each view's in-play guard, as a unit's stats are.
 */
export interface IUpgradeInPlayCharacteristics {

    /** The card the upgrade is attached to: a unit for most upgrades, or a base for a Fortify upgrade. */
    readonly parentCard: ICardReference;

    /** As {@link parentCard}, asserting that it is a unit (it is a base for a Fortify upgrade). */
    readonly parentUnit: ICardReference;

    /** Who controlled the parent card at the view's moment. */
    readonly parentCardController: Player;
}

/**
 * The questions about a unit's or a base's upgrades, at the view's moment. Not characteristics a record
 * holds: each view answers them from the upgrades it has.
 */
export interface IUpgradeQuestions {

    /** Whether `upgrade` names one of the card's upgrades, compared by copy as {@link ICopyComparison.is} does. */
    hasUpgrade(upgrade: CardCopy): boolean;

    /**
     * Whether any of the card's upgrades has the trait. On the last-known view of a card that left play,
     * each upgrade answers as its own last-known view does.
     */
    hasUpgradeWithTrait(trait: Trait): boolean;
}

/** The questions about the card an upgrade in play is attached to, at the view's moment. */
export interface IAttachmentQuestions {

    /** Whether the upgrade is attached to the copy `card` names, compared as {@link ICopyComparison.is} does. */
    isAttachedTo(card: CardCopy): boolean;

    /** Whether the upgrade is attached to a base, as a Fortify upgrade is, rather than to a unit. */
    isAttachedToBase(): boolean;
}

// =================================================================================================
// The last-known view

/**
 * The last-known view of a card: its characteristics as of the moment the reference represents.
 *
 * A card can be read at two moments, and each view answers about exactly one of them. The call that
 * returns a view names its moment, so a reader can see which one every line reads (D-37):
 *
 * - **The last-known view**, from `getLastKnownProperties(ref)`: this type. For a card that left play
 *   during the current action, the moment is the instant it left, and the view answers from the record
 *   written then: last known information (SWU 8.11). Otherwise the moment is now. It holds the card's
 *   characteristics and nothing else. Its in-play guard is `wasInPlay()` / `asInPlay()`.
 * - **The current view**, from `getCurrentProperties(cardOrRef)`: {@link ICurrentCardProperties}. Always
 *   now, never a record. It holds the same characteristics, and adds presence: whether the card is in
 *   play, where it is (`zoneName`, `zone`), and whether it is attached, a resource, attacking or
 *   defending. Its in-play guard is `isInPlay()` / `asInPlay()`.
 *
 * Presence exists only on the current view. Asked about a card that left play, "is it in play?" or
 * "where is it?" is a question about now, and a last-known view would answer it about the moment the
 * card left. So those reads do not compile here, and an author who needs one has to ask the current
 * view:
 *
 * ```ts
 * cardStates.getCurrentProperties(context.source).isInPlay()                           // did it survive?
 * cardStates.getLastKnownProperties(context.event.cardRef).asUnit().asInPlay().power  // its power as it left
 * ```
 *
 * ### Narrowing
 *
 * Two parallel families reach the kind-specific and in-play-only characteristics:
 *
 * - `isX()` (and `wasInPlay()`): a type guard, for when the card legitimately might not be that shape
 * - `asX()` (and `asInPlay()`): asserts and narrows, for when the ability requires that shape and
 *   anything else is a bug (D-14)
 *
 * The same pairs reach what only some cards hold: `canBeDamaged()` and `asDamageable()` for `damage`,
 * `hp` and `remainingHp`, `canBeExhausted()` and `asExhaustable()` for `exhausted`, and `hasCost()` and
 * `asCosted()` for `cost` and `printedCost`. The first two ask about the view's moment, not only the
 * kind as `Card`'s do: a unit takes damage only in play, and has a ready state only in play or as a
 * resource. A card typed as a base gets a base's view from the getter, which holds a base's members
 * without either.
 *
 * ```ts
 * // the ability only makes sense for a unit that was in play, so assert
 * const power = cardStates.getLastKnownProperties(ref).asUnit().asInPlay().power;
 *
 * // zero is a legitimate answer here, so guard
 * const props = cardStates.getLastKnownProperties(ref);
 * const count = props.isUnit() && props.wasInPlay() ? props.upgrades.length : 0;
 * ```
 *
 * Card-valued relations (`upgrades`, `parentCard`, …) are {@link ICardReference}s: read them through
 * the getter in turn.
 */
export interface ILastKnownCardProperties extends ICardCharacteristics {
    isUnit(): this is ILastKnownUnitProperties;

    /** Narrows to a unit, failing if this does not describe one. */
    asUnit(): ILastKnownUnitProperties;

    isUpgrade(): this is ILastKnownUpgradeProperties;

    /** Narrows to an upgrade, failing if this does not describe one. */
    asUpgrade(): ILastKnownUpgradeProperties;

    isBase(): this is ILastKnownBaseProperties;

    /**
     * Whether the card had a ready or exhausted state at the view's moment: a unit in play, a leader, or
     * any card in the resource zone. Unlike `Card.canBeExhausted()`, false for a unit in the discard pile.
     */
    canBeExhausted(): this is ILastKnownExhaustableProperties;

    /** Narrows as {@link canBeExhausted} does, failing if the card had no ready or exhausted state then. */
    asExhaustable(): ILastKnownExhaustableProperties;

    /**
     * Whether the card took damage at the view's moment: a base always, a unit only in play. Unlike
     * `Card.canBeDamaged()`, false for a unit in hand.
     */
    canBeDamaged(): this is ILastKnownDamageableProperties;

    /** Narrows as {@link canBeDamaged} does, failing if the card took no damage then. */
    asDamageable(): ILastKnownDamageableProperties;

    // ----- kind checks that narrow to the kind they imply, as the card's own do

    isEvent(): this is ILastKnownEventProperties;
    isNonLeaderUnit(): this is ILastKnownUnitProperties;
    isTokenUnit(): this is ILastKnownUnitProperties;

    /** A leader is a unit only while it is deployed in an arena, so this narrows to a unit in play. */
    isLeaderUnit(): this is ILastKnownUnitInPlayProperties;
    isTokenUpgrade(): this is ILastKnownUpgradeProperties;
    isShield(): this is ILastKnownUpgradeProperties;
    isExperience(): this is ILastKnownUpgradeProperties;
    isAdvantage(): this is ILastKnownUpgradeProperties;
    isWeakness(): this is ILastKnownUpgradeProperties;

    /**
     * Whether the card was in play at the moment the reference represents: in an arena, or attached to
     * a base. A card that left play during the current action was in play when it left, so this is true
     * for it. It does not say whether the card is still in play; ask the current view's `isInPlay()`.
     *
     * A base, and a leader in the base zone, answer false, as `Card.isInPlay()` does, although the
     * rules count them as in play (SWU 4.9.1).
     */
    wasInPlay(): boolean;
}

/** An event, on the last-known view. */
export interface ILastKnownEventProperties extends ILastKnownCardProperties, ICostCharacteristics {}

/** A card with a ready or exhausted state, on the last-known view. */
export interface ILastKnownExhaustableProperties extends ILastKnownCardProperties, IExhaustableCharacteristics {}

/** A card that takes damage, on the last-known view. */
export interface ILastKnownDamageableProperties extends ILastKnownCardProperties, IDamageableCharacteristics {}

/** A base, on the last-known view. */
export interface ILastKnownBaseProperties extends ILastKnownDamageableProperties, IBaseCharacteristics, IUpgradeQuestions {}

/**
 * A unit card on the last-known view, whether or not it was in play.
 *
 * In-play characteristics (`power`, `upgrades`, …) are reachable only after narrowing with
 * {@link wasInPlay} or {@link asInPlay}. A unit that left play during the current action was in play
 * when it left, so it has them.
 */
export interface ILastKnownUnitProperties extends ILastKnownCardProperties, IUnitCharacteristics {
    wasInPlay(): this is ILastKnownUnitInPlayProperties;

    /** Narrows to a unit that was in play at the represented moment, failing if it was not. */
    asInPlay(): ILastKnownUnitInPlayProperties;
}

/** A unit that was in play at the represented moment, on the last-known view. */
export interface ILastKnownUnitInPlayProperties extends ILastKnownUnitProperties, ILastKnownExhaustableProperties,
    ILastKnownDamageableProperties, IUnitInPlayCharacteristics, IUpgradeQuestions {

    /** Redeclared because the bases disagree: the unit's guard narrows. */
    wasInPlay(): this is ILastKnownUnitInPlayProperties;
}

/**
 * An upgrade on the last-known view, whether or not it was attached. The card it was attached to is
 * reachable only after narrowing with {@link wasInPlay} or {@link asInPlay}.
 */
export interface ILastKnownUpgradeProperties extends ILastKnownCardProperties, IUpgradeCharacteristics {
    wasInPlay(): this is ILastKnownUpgradeInPlayProperties;

    /** Narrows to an upgrade that was in play, and so attached, failing if it was not. */
    asInPlay(): ILastKnownUpgradeInPlayProperties;
}

/** An upgrade that was in play, and so attached, at the represented moment, on the last-known view. */
export interface ILastKnownUpgradeInPlayProperties extends ILastKnownUpgradeProperties, IUpgradeInPlayCharacteristics, IAttachmentQuestions {}

// =================================================================================================
// The current view

/**
 * The current view through a reference, which may name a copy of the card that no longer exists: the
 * card has since re-entered play or moved into a hidden zone, which makes it a new copy (SWU 8.5.4).
 *
 * Holds presence: whether the copy is in play, attached or a resource, where it is, and whether it is
 * in an attack. A copy that no longer exists answers each of these as a copy that is nowhere: not in
 * play, attached or a resource, in no zone, and in no attack. An ability that holds that copy has lost
 * track of the card, so these are the answers the rules give it, and a presence read needs no check.
 *
 * Everything else needs {@link isSameCopy} first, which narrows to the full current view. A
 * characteristic is usually read from the last-known view instead:
 *
 * ```ts
 * const now = cardStates.getCurrentProperties(context.event.cardRef);
 * if (now.zoneName === ZoneName.Discard) { … }               // false for a copy that no longer exists
 * if (now.isSameCopy() && now.hasWhenPlayedAbility()) { … }  // the full view, for the same copy only
 * ```
 *
 * Asked about a `Card` rather than a reference, the getter returns the full
 * {@link ICurrentCardProperties} directly, because a card is always its own current copy.
 */
export interface ICurrentRefProperties extends ICopyComparison {

    /** Reference to the copy this view describes. */
    readonly ref: ICardReference;

    /**
     * Whether the card is still the copy the reference names: it has not since re-entered play or moved
     * into a hidden zone. Narrows to the full current view.
     */
    isSameCopy(): this is ICurrentCardProperties;

    // ----- presence, which a copy that no longer exists answers as a copy that is nowhere

    /**
     * Whether the copy is in play now, as `Card.isInPlay()` answers it: in an arena, or attached to a
     * base. A base, and a leader in the base zone, answer false here, although the rules count them as
     * in play (SWU 4.9.1). A copy that no longer exists is not in play.
     */
    isInPlay(): boolean;

    /** Whether the copy is attached to another card now. A copy that no longer exists is not. */
    isAttached(): boolean;

    /** Whether the copy is in its controller's resource zone now. A copy that no longer exists is not. */
    isResource(): boolean;

    /** The zone the copy is in now, or `null` for a copy that no longer exists, which is in none. */
    readonly zoneName: ZoneName | null;

    /**
     * The zone the copy is in now, or `null` for a copy that no longer exists.
     *
     * LKI migration, temporary: the live zone, whose cards are live Cards: of D-37's presence members, this one stays
     * on the views only until D-40's present switch.
     * The present switch removes it, tentatively (open question 10 in the decisions doc); zoneName stays and the current view gains captor, a reference (long-term-project-docs/lki-migration-guide.md, "Coming next").
     * Final form: deleted at C5, tentatively (open question 10); `readonly captor: ICardReference | null;` takes its place, and `zone.name` is read as `zoneName`.
     */
    readonly zone: Zone | null;

    /**
     * Whether the copy is attacking now. Every card answers, where `Card` fails outside the arenas: a
     * card that is not a unit in an arena is not attacking, and neither is a copy that no longer exists.
     */
    isAttacking(): boolean;

    /**
     * Whether the copy is defending in an attack now, which only a unit in an arena or a base can be.
     * Every other card, and a copy that no longer exists, answers false.
     */
    isDefending(): boolean;

    /**
     * The attack the copy is part of now, as attacker or defender, or `null`: always for a card that is
     * neither a unit in an arena nor a base, and for a copy that no longer exists.
     */
    readonly activeAttack: Attack | null;
}

/**
 * The current view of a card: the card as it is now, never last known information. See
 * {@link ILastKnownCardProperties} for the two views and when to use each.
 *
 * Its members answer as the card's do, including where the card's fail: an in-play stat of a unit out
 * of play fails here, as on `Card`. The attack members are the exception: they answer for every card,
 * and a card outside the zones where attacks happen, where `Card`'s fail, is in no attack (D-37).
 *
 * Use it for presence, for a card found in a zone (a selector's candidate, D-38), and for the few
 * rulings that ask about a characteristic as it is now (register §F.1).
 */
export interface ICurrentCardProperties extends ICardCharacteristics, ICurrentRefProperties {
    isUnit(): this is ICurrentUnitProperties;

    /** Narrows to a unit, failing if this does not describe one. */
    asUnit(): ICurrentUnitProperties;

    isUpgrade(): this is ICurrentUpgradeProperties;

    /** Narrows to an upgrade, failing if this does not describe one. */
    asUpgrade(): ICurrentUpgradeProperties;

    isBase(): this is ICurrentBaseProperties;

    /**
     * Whether the card has a ready or exhausted state now: a unit in play, a leader, or any card in the
     * resource zone. Unlike `Card.canBeExhausted()`, false for a unit in the discard pile.
     */
    canBeExhausted(): this is ICurrentExhaustableProperties;

    /** Narrows as {@link canBeExhausted} does, failing if the card has no ready or exhausted state now. */
    asExhaustable(): ICurrentExhaustableProperties;

    /** Whether the card takes damage now: a base always, a unit only in play. Unlike `Card.canBeDamaged()`, false for a unit in hand. */
    canBeDamaged(): this is ICurrentDamageableProperties;

    /** Narrows as {@link canBeDamaged} does, failing if the card takes no damage now. */
    asDamageable(): ICurrentDamageableProperties;

    // ----- kind checks that narrow to the kind they imply, as the card's own do

    isEvent(): this is ICurrentEventProperties;
    isNonLeaderUnit(): this is ICurrentUnitProperties;
    isTokenUnit(): this is ICurrentUnitProperties;

    /** A leader is a unit only while it is deployed in an arena, so this narrows to a unit in play. */
    isLeaderUnit(): this is ICurrentUnitInPlayProperties;
    isTokenUpgrade(): this is ICurrentUpgradeProperties;
    isShield(): this is ICurrentUpgradeProperties;
    isExperience(): this is ICurrentUpgradeProperties;
    isAdvantage(): this is ICurrentUpgradeProperties;
    isWeakness(): this is ICurrentUpgradeProperties;

    // ----- presence, the rest of which is on the reference's view

    /** The zone the card is in now: a card's current copy is always in one. */
    readonly zoneName: ZoneName;

    // ----- abilities, which effects can grant and take away, so only the current view answers about them

    /** Whether the card has a When Defeated ability now: one it has gained counts, and one it has lost does not. */
    hasWhenDefeatedAbility(): boolean;

    /** Whether the card has a When Played ability now: one it has gained counts, and one it has lost does not. */
    hasWhenPlayedAbility(): boolean;

    /**
     * Whether the card has any ability now: a constant, action or triggered ability, or a keyword. A card
     * whose abilities are all blanked has none.
     */
    hasAnyAbility(): boolean;
}

/**
 * The current view of a card known to be in play now, such as a selector's candidate from an arena (D-38).
 * Its kind checks narrow straight to the in-play views, so a unit's stats and an upgrade's parent need no
 * in-play guard. A base is never in play in the sense of `isInPlay()`, so `isBase()` narrows as it does on
 * {@link ICurrentCardProperties}.
 *
 * A type only: the object behind it is the ordinary current view, and the engine code that hands one out
 * vouches that the card is in play.
 */
export interface ICurrentInPlayCardProperties extends ICurrentCardProperties {
    isUnit(): this is ICurrentUnitInPlayProperties;
    asUnit(): ICurrentUnitInPlayProperties;
    isUpgrade(): this is ICurrentUpgradeInPlayProperties;
    asUpgrade(): ICurrentUpgradeInPlayProperties;
    isNonLeaderUnit(): this is ICurrentUnitInPlayProperties;
    isTokenUnit(): this is ICurrentUnitInPlayProperties;
    isTokenUpgrade(): this is ICurrentUpgradeInPlayProperties;
    isShield(): this is ICurrentUpgradeInPlayProperties;
    isExperience(): this is ICurrentUpgradeInPlayProperties;
    isAdvantage(): this is ICurrentUpgradeInPlayProperties;
    isWeakness(): this is ICurrentUpgradeInPlayProperties;
}

/** An event, on the current view. */
export interface ICurrentEventProperties extends ICurrentCardProperties, ICostCharacteristics {}

/** A card with a ready or exhausted state, on the current view. */
export interface ICurrentExhaustableProperties extends ICurrentCardProperties, IExhaustableCharacteristics {}

/** A card that takes damage, on the current view. */
export interface ICurrentDamageableProperties extends ICurrentCardProperties, IDamageableCharacteristics {}

/** A base, on the current view. */
export interface ICurrentBaseProperties extends ICurrentDamageableProperties, IBaseCharacteristics, IUpgradeQuestions {}

/**
 * A unit card on the current view, whether or not it is in play.
 *
 * In-play characteristics (`power`, `upgrades`, …) are reachable only after narrowing with
 * {@link isInPlay} or {@link asInPlay}.
 */
export interface ICurrentUnitProperties extends ICurrentCardProperties, IUnitCharacteristics {
    isInPlay(): this is ICurrentUnitInPlayProperties;

    /** Narrows to a unit in play now, failing if it is not. */
    asInPlay(): ICurrentUnitInPlayProperties;
}

/** A unit in play now, on the current view. */
export interface ICurrentUnitInPlayProperties extends ICurrentUnitProperties, ICurrentExhaustableProperties,
    ICurrentDamageableProperties, IUnitInPlayCharacteristics, IUpgradeQuestions {

    /** Redeclared because the bases disagree: the unit's guard narrows. */
    isInPlay(): this is ICurrentUnitInPlayProperties;
}

/**
 * An upgrade on the current view, whether or not it is attached. The card it is attached to is
 * reachable only after narrowing with {@link isInPlay} or {@link asInPlay}.
 */
export interface ICurrentUpgradeProperties extends ICurrentCardProperties, IUpgradeCharacteristics {
    isInPlay(): this is ICurrentUpgradeInPlayProperties;

    /** Narrows to an upgrade in play now, and so attached, failing if it is not. */
    asInPlay(): ICurrentUpgradeInPlayProperties;
}

/** An upgrade in play now, and so attached, on the current view. */
export interface ICurrentUpgradeInPlayProperties extends ICurrentUpgradeProperties, IUpgradeInPlayCharacteristics, IAttachmentQuestions {}

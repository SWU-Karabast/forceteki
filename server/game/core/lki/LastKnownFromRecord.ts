import type { Arena, Aspect, CardType, KeywordName, Trait } from '../Constants';
import type { NumericKeywordName } from '../../Interfaces';
import type { Player } from '../Player';
import { Contract } from '../utils/Contract';
import type { CardRef, ICardReference } from './CardRef';
import type {
    CardCopy,
    ICardKeyword,
    ICostCharacteristics,
    ILastKnownBaseProperties,
    ILastKnownDamageableProperties,
    ILastKnownEventProperties,
    ILastKnownExhaustableProperties,
    ILastKnownUnitInPlayProperties,
    ILastKnownUnitProperties,
    ILastKnownUpgradeInPlayProperties,
    ILastKnownUpgradeProperties
} from './CardPropertiesInterfaces';
import type { IRecordedCardState, RecordedGroup } from './CardRecord';
import { namesAnyOf, namesSameCopy, notOfKind, refusePresence } from './ViewHelpers';

function asList<T>(items: T | readonly T[] | ReadonlySet<T>): readonly T[] {
    // a read-only set or array is a `Set` or an `Array` at runtime, which the compiler cannot narrow to
    if (items instanceof Set) {
        return [...(items as ReadonlySet<T>)];
    }
    return Array.isArray(items) ? items as readonly T[] : [items as T];
}

/**
 * The last-known view of a card that left play during the current action: its characteristics as they
 * were at that instant, from the record written then (D-37).
 *
 * Holds the characteristics of every kind of card; the view interfaces decide which of them a caller can
 * reach. A record holds only what the card had when it left: a unit's in-play stats only if it was in
 * play, an upgrade's parent only if it was attached. Asking for anything else fails and names the zone
 * the card left from.
 *
 * Has no presence members (D-37); see {@link refusePresence}. The record is immutable and shared between
 * readers. Long-lived holders store the values they need rather than this view (D-16).
 */
export class LastKnownFromRecord implements ILastKnownUnitInPlayProperties, ILastKnownUpgradeInPlayProperties, ILastKnownBaseProperties {
    public constructor(
        public readonly ref: CardRef,
        private readonly record: IRecordedCardState
    ) {}

    // ----- comparing copies

    public is(other: CardCopy | null | undefined): boolean {
        return namesSameCopy(this.ref, other);
    }

    public isOneOf(others: Iterable<CardCopy>): boolean {
        return namesAnyOf(this.ref, others);
    }

    // ----- characteristics

    public get title(): string {
        return this.record.title;
    }

    public get subtitle(): string | null {
        return this.record.subtitle;
    }

    public get type(): CardType {
        return this.record.type;
    }

    public get controller(): Player {
        return this.record.controller;
    }

    public get owner(): Player {
        return this.record.owner;
    }

    public get traits(): ReadonlySet<Trait> {
        // A copy, because a Set cannot be frozen and the record is shared between readers (D-17).
        return new Set(this.record.traits);
    }

    public get aspects(): readonly Aspect[] {
        return this.record.aspects;
    }

    public get keywords(): readonly ICardKeyword[] {
        return this.record.keywords;
    }

    public get unique(): boolean {
        return this.record.unique;
    }

    public get arena(): Arena | null {
        return this.record.arena;
    }

    public hasCost(): this is ICostCharacteristics {
        return this.record.cost != null;
    }

    public asCosted(): this & ICostCharacteristics {
        Contract.assertTrue(this.hasCost(), notOfKind(this.ref, 'a card with a cost', this.record.type));
        return this;
    }

    public get cost(): number {
        return this.group('cost', 'cost').cost;
    }

    public get printedCost(): number {
        return this.group('cost', 'printedCost').printedCost;
    }

    public hasSomeTrait(traits: Trait | readonly Trait[] | ReadonlySet<Trait>): boolean {
        return asList(traits).some((trait) => this.record.traits.includes(trait));
    }

    public hasEveryTrait(traits: readonly Trait[] | ReadonlySet<Trait>): boolean {
        return asList(traits).every((trait) => this.record.traits.includes(trait));
    }

    public hasSomeAspect(aspects: Aspect | readonly Aspect[] | ReadonlySet<Aspect>): boolean {
        return asList(aspects).some((aspect) => this.record.aspects.includes(aspect));
    }

    public hasEveryAspect(aspects: readonly Aspect[] | ReadonlySet<Aspect>): boolean {
        return asList(aspects).every((aspect) => this.record.aspects.includes(aspect));
    }

    public hasSomeKeyword(keywords: KeywordName | readonly KeywordName[] | ReadonlySet<KeywordName>): boolean {
        return asList(keywords).some((name) => this.record.keywords.some((keyword) => keyword.name === name));
    }

    public getNumericKeywordTotal(keywordName: NumericKeywordName): number | null {
        return this.record.numericKeywordTotals[keywordName] ?? null;
    }

    // ----- kind checks, as the card answered them when it was recorded

    public isUnit(): this is ILastKnownUnitProperties {
        return this.record.checks.isUnit;
    }

    public asUnit(): ILastKnownUnitProperties {
        Contract.assertTrue(this.record.checks.isUnit, notOfKind(this.ref, 'a unit', this.record.type));
        return this;
    }

    public isUpgrade(): this is ILastKnownUpgradeProperties {
        return this.record.checks.isUpgrade;
    }

    public asUpgrade(): ILastKnownUpgradeProperties {
        Contract.assertTrue(this.record.checks.isUpgrade, notOfKind(this.ref, 'an upgrade', this.record.type));
        return this;
    }

    public isBase(): this is ILastKnownBaseProperties {
        return this.record.checks.isBase;
    }

    /** As the card answered when it was recorded: whether it had a ready or exhausted state then. */
    public canBeExhausted(): this is ILastKnownExhaustableProperties {
        return this.record.checks.canBeExhausted;
    }

    public asExhaustable(): ILastKnownExhaustableProperties {
        Contract.assertTrue(this.record.checks.canBeExhausted, this.notCapableWhenRecorded('a card that can be exhausted'));
        return this;
    }

    /** As the card answered when it was recorded: whether it took damage then. */
    public canBeDamaged(): this is ILastKnownDamageableProperties {
        return this.record.checks.canBeDamaged;
    }

    public asDamageable(): ILastKnownDamageableProperties {
        Contract.assertTrue(this.record.checks.canBeDamaged, this.notCapableWhenRecorded('a card that can be damaged'));
        return this;
    }

    public canBeInPlay(): boolean {
        return this.record.checks.canBeInPlay;
    }

    public isEvent(): this is ILastKnownEventProperties {
        return this.record.checks.isEvent;
    }

    public isLeader(): boolean {
        return this.record.checks.isLeader;
    }

    public isLeaderUnit(): this is ILastKnownUnitInPlayProperties {
        return this.record.checks.isLeaderUnit;
    }

    public isNonLeaderUnit(): this is ILastKnownUnitProperties {
        return this.record.checks.isNonLeaderUnit;
    }

    public isToken(): boolean {
        return this.record.checks.isToken;
    }

    public isTokenUnit(): this is ILastKnownUnitProperties {
        return this.record.checks.isTokenUnit;
    }

    public isTokenUpgrade(): this is ILastKnownUpgradeProperties {
        return this.record.checks.isTokenUpgrade;
    }

    public isShield(): this is ILastKnownUpgradeProperties {
        return this.record.checks.isShield;
    }

    public isExperience(): this is ILastKnownUpgradeProperties {
        return this.record.checks.isExperience;
    }

    public isAdvantage(): this is ILastKnownUpgradeProperties {
        return this.record.checks.isAdvantage;
    }

    public isWeakness(): this is ILastKnownUpgradeProperties {
        return this.record.checks.isWeakness;
    }

    public isCreditToken(): boolean {
        return this.record.checks.isCreditToken;
    }

    public isForceToken(): boolean {
        return this.record.checks.isForceToken;
    }

    // ----- the in-play guard, as the card answered when it was recorded

    /** Narrows a unit or an upgrade to its in-play members, through their interfaces. */
    public wasInPlay(): this is ILastKnownUnitInPlayProperties & ILastKnownUpgradeInPlayProperties {
        return this.record.wasInPlay;
    }

    public asInPlay(): ILastKnownUnitInPlayProperties & ILastKnownUpgradeInPlayProperties {
        Contract.assertTrue(
            this.record.wasInPlay,
            () => `Expected ${this.ref} to have been in play when it was recorded, but it was in ${this.record.zoneName}`
        );
        return this;
    }

    // ----- a card with a ready or exhausted state

    public get exhausted(): boolean {
        return this.group('exhaustable', 'exhausted').exhausted;
    }

    // ----- a unit, and its in-play stats

    public get printedPower(): number {
        return this.group('unit', 'printedPower').printedPower;
    }

    public get printedHp(): number {
        return this.group('unit', 'printedHp').printedHp;
    }

    public get defaultArena(): Arena {
        return this.group('unit', 'defaultArena').defaultArena;
    }

    public get power(): number {
        return this.inPlayGroup('unitInPlay', 'power').power;
    }

    public get hp(): number {
        return this.inPlayGroup('unitInPlay', 'hp').hp;
    }

    public get damage(): number {
        return this.inPlayGroup('unitInPlay', 'damage').damage;
    }

    public get remainingHp(): number {
        return this.inPlayGroup('unitInPlay', 'remainingHp').remainingHp;
    }

    public get upgrades(): readonly ICardReference[] {
        return this.inPlayGroup('unitInPlay', 'upgrades').upgrades;
    }

    public get capturedUnits(): readonly ICardReference[] {
        return this.inPlayGroup('unitInPlay', 'capturedUnits').capturedUnits;
    }

    public isUpgraded(): boolean {
        return this.inPlayGroup('unitInPlay', 'isUpgraded').isUpgraded;
    }

    public hasUpgrade(upgrade: CardCopy): boolean {
        return this.inPlayGroup('unitInPlay', 'hasUpgrade').upgrades.some((ref) => namesSameCopy(ref, upgrade));
    }

    /** Each upgrade as its own last-known view answers: from its record if it left play with the unit. */
    public hasUpgradeWithTrait(trait: Trait): boolean {
        const cardStates = this.ref.getCardForEngine().game.cardStates;
        return this.inPlayGroup('unitInPlay', 'hasUpgradeWithTrait').upgrades
            .some((ref) => cardStates.getLastKnownProperties(ref).hasSomeTrait(trait));
    }

    public hasShield(): boolean {
        return this.inPlayGroup('unitInPlay', 'hasShield').hasShield;
    }

    public hasExperience(): boolean {
        return this.inPlayGroup('unitInPlay', 'hasExperience').hasExperience;
    }

    public hasWeakness(): boolean {
        return this.inPlayGroup('unitInPlay', 'hasWeakness').hasWeakness;
    }

    // ----- an upgrade, and the card it was attached to

    public get printedUpgradePower(): number {
        return this.group('upgrade', 'printedUpgradePower').printedUpgradePower;
    }

    public get printedUpgradeHp(): number {
        return this.group('upgrade', 'printedUpgradeHp').printedUpgradeHp;
    }

    public get parentCard(): ICardReference {
        return this.inPlayGroup('upgradeInPlay', 'parentCard').parentCard;
    }

    public get parentUnit(): ICardReference {
        const parentUnit = this.inPlayGroup('upgradeInPlay', 'parentUnit').parentUnit;
        Contract.assertNotNullLike(
            parentUnit,
            `${this.ref} was attached to a base, not a unit, when it was recorded. Read parentCard instead.`
        );
        return parentUnit;
    }

    public get parentCardController(): Player {
        return this.inPlayGroup('upgradeInPlay', 'parentCardController').parentCardController;
    }

    public isAttachedTo(card: CardCopy): boolean {
        return namesSameCopy(this.inPlayGroup('upgradeInPlay', 'isAttachedTo').parentCard, card);
    }

    /** The record holds no parent unit for an upgrade that was attached to a base. */
    public isAttachedToBase(): boolean {
        return this.inPlayGroup('upgradeInPlay', 'isAttachedToBase').parentUnit == null;
    }

    /** The failure message of a capability assertion, naming the type and zone the card was recorded in. */
    private notCapableWhenRecorded(capability: string): () => string {
        return () => `Expected ${this.ref} to be ${capability}, but it was a ${this.record.type} in ${this.record.zoneName} when it was recorded`;
    }

    /**
     * A group of the record, failing if the card did not have those characteristics when it was recorded:
     * asking for one is a programming error, and fails loudly (D-14).
     */
    private group<TGroup extends RecordedGroup>(group: TGroup, member: string): NonNullable<IRecordedCardState[TGroup]> {
        const values = this.record[group];
        Contract.assertNotNullLike(
            values,
            `Property '${member}' was not recorded for ${this.ref}, because the card did not have it when it left ` +
            `${this.record.zoneName}.`
        );
        return values;
    }

    /** As {@link group}, for in-play stats, with a message that names the guard. */
    private inPlayGroup<TGroup extends 'unitInPlay' | 'upgradeInPlay'>(group: TGroup, member: string): NonNullable<IRecordedCardState[TGroup]> {
        Contract.assertTrue(
            this.record.wasInPlay,
            () => `Attempting to read in-play property '${member}' from the record for ${this.ref}, ` +
              'which was not in play when it was recorded. Narrow with wasInPlay() first.'
        );
        return this.group(group, member);
    }
}

refusePresence(LastKnownFromRecord);

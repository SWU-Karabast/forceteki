import type { ZoneName } from '../Constants';
import type { Attack } from '../attack/Attack';
import type { Zone } from '../../Interfaces';
import { Contract } from '../utils/Contract';
import type {
    ICurrentBaseProperties,
    ICurrentCardProperties,
    ICurrentDamageableProperties,
    ICurrentEventProperties,
    ICurrentExhaustableProperties,
    ICurrentUnitInPlayProperties,
    ICurrentUnitProperties,
    ICurrentUpgradeInPlayProperties,
    ICurrentUpgradeProperties
} from './CardPropertiesInterfaces';
import { notOfKind } from './ViewHelpers';
import { ViewFromCard } from './ViewFromCard';

/**
 * The current view of a card's current copy: the card as it is now, never a record (D-37, D-38). The
 * only view with presence: where the card is, and whether it is in play, attached, a resource or in an
 * attack.
 *
 * A reference to a copy that no longer exists gets {@link CurrentOfFormerCopy} instead.
 */
export class CurrentFromCard extends ViewFromCard
    implements ICurrentUnitInPlayProperties, ICurrentUpgradeInPlayProperties, ICurrentBaseProperties {
    public isSameCopy(): this is ICurrentCardProperties {
        return true;
    }

    public asSameCopy(): ICurrentCardProperties {
        return this;
    }

    public isUnit(): this is ICurrentUnitProperties {
        return this.card.isUnit();
    }

    public asUnit(): ICurrentUnitProperties {
        Contract.assertTrue(this.card.isUnit(), notOfKind(this.ref, 'a unit', this.card.type));
        return this;
    }

    public isUpgrade(): this is ICurrentUpgradeProperties {
        return this.card.isUpgrade();
    }

    public asUpgrade(): ICurrentUpgradeProperties {
        Contract.assertTrue(this.card.isUpgrade(), notOfKind(this.ref, 'an upgrade', this.card.type));
        return this;
    }

    public isBase(): this is ICurrentBaseProperties {
        return this.card.isBase();
    }

    public canBeExhausted(): this is ICurrentExhaustableProperties {
        return this.card.canBeExhausted();
    }

    public asExhaustable(): ICurrentExhaustableProperties {
        Contract.assertTrue(this.card.canBeExhausted(), notOfKind(this.ref, 'a card that can be exhausted', this.card.type));
        return this;
    }

    public canBeDamaged(): this is ICurrentDamageableProperties {
        return this.card.canBeDamaged();
    }

    public asDamageable(): ICurrentDamageableProperties {
        Contract.assertTrue(this.card.canBeDamaged(), notOfKind(this.ref, 'a card that can be damaged', this.card.type));
        return this;
    }

    public isEvent(): this is ICurrentEventProperties {
        return this.card.isEvent();
    }

    public isNonLeaderUnit(): this is ICurrentUnitProperties {
        return this.card.isNonLeaderUnit();
    }

    public isTokenUnit(): this is ICurrentUnitProperties {
        return this.card.isTokenUnit();
    }

    public isLeaderUnit(): this is ICurrentUnitInPlayProperties {
        return this.card.isLeaderUnit();
    }

    public isTokenUpgrade(): this is ICurrentUpgradeProperties {
        return this.card.isTokenUpgrade();
    }

    public isShield(): this is ICurrentUpgradeProperties {
        return this.card.isShield();
    }

    public isExperience(): this is ICurrentUpgradeProperties {
        return this.card.isExperience();
    }

    public isAdvantage(): this is ICurrentUpgradeProperties {
        return this.card.isAdvantage();
    }

    public isWeakness(): this is ICurrentUpgradeProperties {
        return this.card.isWeakness();
    }

    // ----- abilities, as the card has them now

    public hasWhenDefeatedAbility(): boolean {
        return this.card.canRegisterTriggeredAbilities() && this.card.getWhenDefeatedAbilities().length > 0;
    }

    public hasWhenPlayedAbility(): boolean {
        return this.card.canRegisterTriggeredAbilities() && this.card.getTriggeredAbilities().some((ability) => ability.isWhenPlayed);
    }

    public hasAnyAbility(): boolean {
        const card = this.card;
        return card.getConstantAbilities().length > 0 ||
          card.getActionAbilities().length > 0 ||
          (card.canRegisterTriggeredAbilities() && card.getTriggeredAbilities().length > 0) ||
          card.keywords.length > 0;
    }

    // ----- presence

    public get zoneName(): ZoneName {
        return this.card.zoneName;
    }

    public get zone(): Zone | null {
        return this.card.zone;
    }

    /** Narrows a unit or an upgrade to its in-play members, through their interfaces. */
    public isInPlay(): this is ICurrentUnitInPlayProperties & ICurrentUpgradeInPlayProperties {
        return this.isInPlayNow();
    }

    public asInPlay(): ICurrentUnitInPlayProperties & ICurrentUpgradeInPlayProperties {
        Contract.assertTrue(this.isInPlayNow(), () => `Expected ${this.ref} to be in play, but it is in ${this.card.zoneName}`);
        return this;
    }

    public isAttached(): boolean {
        return this.card.canBeInPlay() && this.card.isAttached();
    }

    public isResource(): boolean {
        return this.card.isResource();
    }

    // The attack members fail as on `Card` outside the zones where attacks happen.

    public isAttacking(): boolean {
        return this.unitCard('isAttacking').isAttacking();
    }

    public isDefending(): boolean {
        const card = this.card;
        Contract.assertTrue(card.canBeDamaged(), () => `'isDefending' does not apply to ${this.ref}, which cannot be damaged`);
        return card.isDefending();
    }

    public get activeAttack(): Attack | null {
        const card = this.card;
        Contract.assertTrue(card.canBeDamaged(), () => `'activeAttack' does not apply to ${this.ref}, which cannot be damaged`);
        return card.activeAttack;
    }

    protected override get inPlayGuardName(): string {
        return 'isInPlay()';
    }
}

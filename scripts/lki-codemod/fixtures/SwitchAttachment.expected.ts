// Questions about the card an upgrade candidate is attached to, as the sweep writes them (through the getter), become
// the view's own: `isAttachedToBase()`, `isAttachedTo()` and `parentCardController`. Any other read of that card
// stays on the getter, and is given the view's reference; the current view of a reference reads a presence member
// after `asSameCopy()`. A setup method whose `cardStates` the switch leaves unused loses it, as the sweep would have
// left it; one still reading through it keeps it.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { ILeaderUnitAbilityRegistrar, ILeaderUnitLeaderSideAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import { LeaderUnitCard } from '../../core/card/LeaderUnitCard';
import { Trait, WildcardCardType, WildcardRelativePlayer, ZoneName } from '../../core/Constants';
import type { ICardStateGetter } from '../../core/lki/CardStateGetter';

export default class SwitchAttachment extends LeaderUnitCard {
    protected override getImplementationId() {
        return { id: 'fixture-switch-attachment', internalName: 'fixture-switch-attachment' };
    }

    protected override setupLeaderSideAbilities(registrar: ILeaderUnitLeaderSideAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addActionAbility({
            title: 'Defeat an upgrade on a friendly unit',
            cost: AbilityHelper.costs.exhaustSelf(),
            targetResolver: {
                cardTypeFilter: WildcardCardType.Upgrade,
                controller: WildcardRelativePlayer.Any,
                cardCondition: (cardCurrent, context) =>
                    cardCurrent.isUpgrade() &&
                    !cardCurrent.isAttachedToBase() &&
                    cardCurrent.parentCardController === context.player,
                immediateEffect: AbilityHelper.immediateEffects.defeat()
            }
        });
    }

    protected override setupLeaderUnitSideAbilities(registrar: ILeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addOnAttackAbility({
            title: 'Defeat an upgrade on a base, or on another unit that is not a Vehicle',
            optional: true,
            targetResolver: {
                cardTypeFilter: WildcardCardType.Upgrade,
                controller: WildcardRelativePlayer.Any,
                cardCondition: (cardCurrent, context) =>
                    cardCurrent.isUpgrade() &&
                    (cardCurrent.isAttachedToBase() ||
                      (!cardCurrent.isAttachedTo(context.source) && !cardStates.getLastKnownProperties(cardCurrent.parentCard).hasSomeTrait(Trait.Vehicle))),
                immediateEffect: AbilityHelper.immediateEffects.defeat()
            }
        });

        registrar.addActionAbility({
            title: 'Defeat an upgrade on a ground unit',
            cost: AbilityHelper.costs.exhaustSelf(),
            targetResolver: {
                cardTypeFilter: WildcardCardType.Upgrade,
                controller: WildcardRelativePlayer.Any,
                cardCondition: (cardCurrent) => cardCurrent.isUpgrade() && cardStates.getCurrentProperties(cardCurrent.parentCard).asSameCopy().zoneName === ZoneName.GroundArena,
                immediateEffect: AbilityHelper.immediateEffects.defeat()
            }
        });
    }
}

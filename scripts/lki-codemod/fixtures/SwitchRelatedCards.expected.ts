// hand fix, input line 63: reads `getPower` on `card.parentCard`, a reference on the view, and the getter's view has `power` only after a guard: switch it by hand
// against views, line 66: Property 'getPower' does not exist on type 'ICardReference'.
// Reads of the cards attached to a candidate, or of the card it is attached to, written on those cards, as in a set
// the sweep has not reached. On the view they are references: the questions the view answers become its own
// (`hasUpgradeWithTrait()`, `hasUpgrade()`, `isAttachedToBase()`, `parentCardController`), and any other read goes
// through the getter, which brings `cardStates` into scope: the current view's after `asSameCopy()`, as the getter
// gives a reference's. A comparison with `null` stays. A read that the getter's view has only after a guard is listed
// for a hand fix.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { IUpgradeAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import { UpgradeCard } from '../../core/card/UpgradeCard';
import { Trait, WildcardCardType, WildcardRelativePlayer, ZoneName } from '../../core/Constants';
import type { ICardStateGetter } from '../../core/lki/CardStateGetter';

export default class SwitchRelatedCards extends UpgradeCard {
    protected override getImplementationId() {
        return { id: 'fixture-switch-related-cards', internalName: 'fixture-switch-related-cards' };
    }

    public override setupCardAbilities(registrar: IUpgradeAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addWhenPlayedAbility({
            title: 'Exhaust a Vehicle unit with no Pilot upgrade, other than the unit this upgrade is attached to',
            targetResolver: {
                cardTypeFilter: WildcardCardType.Unit,
                cardCondition: (currentCard, context) => currentCard.isUnit() && currentCard.hasSomeTrait(Trait.Vehicle) &&
                  !currentCard.hasUpgradeWithTrait(Trait.Pilot) && !currentCard.hasUpgrade(context.source),
                immediateEffect: AbilityHelper.immediateEffects.exhaust()
            }
        });

        registrar.addWhenPlayedAbility({
            title: 'Defeat an upgrade on a friendly unique unit',
            targetResolver: {
                cardTypeFilter: WildcardCardType.Upgrade,
                controller: WildcardRelativePlayer.Any,
                cardCondition: (currentCard, context) => currentCard.isUpgrade() && !currentCard.isAttachedToBase() && currentCard.parentCardController === context.player &&
                  cardStates.getLastKnownProperties(currentCard.parentCard).unique,
                immediateEffect: AbilityHelper.immediateEffects.defeat()
            }
        });

        registrar.addWhenPlayedAbility({
            title: 'Defeat an upgrade on a unit in the space arena',
            targetResolver: {
                cardTypeFilter: WildcardCardType.Upgrade,
                controller: WildcardRelativePlayer.Any,
                cardCondition: (currentCard) => currentCard.isUpgrade() && currentCard.parentCard != null && cardStates.getCurrentProperties(currentCard.parentCard).asSameCopy().zoneName === ZoneName.SpaceArena,
                immediateEffect: AbilityHelper.immediateEffects.defeat()
            }
        });

        registrar.addWhenPlayedAbility({
            title: 'Give a Shield token to a unit with an upgrade its opponent controls, or with 2 or more upgrades',
            targetResolver: {
                cardTypeFilter: WildcardCardType.Unit,
                cardCondition: (currentCard) => currentCard.isUnit() && (currentCard.upgrades.some((upgrade) => cardStates.getLastKnownProperties(upgrade).controller !== currentCard.controller) || currentCard.upgrades.length >= 2),
                immediateEffect: AbilityHelper.immediateEffects.giveShield()
            }
        });

        registrar.addWhenPlayedAbility({
            title: 'Defeat an upgrade on a unit with 3 or less power',
            targetResolver: {
                cardTypeFilter: WildcardCardType.Upgrade,
                controller: WildcardRelativePlayer.Any,
                cardCondition: (currentCard) => currentCard.isUpgrade() && !currentCard.isAttachedToBase() && currentCard.parentCard.getPower() <= 3,
                immediateEffect: AbilityHelper.immediateEffects.defeat()
            }
        });
    }
}

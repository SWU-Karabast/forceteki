import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import { RelativePlayer, WildcardCardType, WildcardZoneName, ZoneName } from '../../../core/Constants';

export default class EzraBridgerFollowTheLight extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: 'ezra-bridger#follow-the-light-id',
            internalName: 'ezra-bridger#follow-the-light',
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addWhenPlayedAbility({
            title: 'Discard a card from your hand. If you do, return a non-leader unit that costs the same as the discarded card to its owner\'s hand.',
            optional: true,
            targetResolver: {
                controller: RelativePlayer.Self,
                zoneFilter: ZoneName.Hand,
                cardTypeFilter: WildcardCardType.Any,
                immediateEffect: AbilityHelper.immediateEffects.discardSpecificCard(),
            },
            ifYouDo: (ifYouDoContext) => ({
                title: 'Return a non-leader unit that costs the same as the discarded card to its owner\'s hand',
                targetResolver: {
                    activePromptTitle: `Return a non-leader unit that costs ${ifYouDoContext.target.printedCost} to its owner's hand`,
                    cardTypeFilter: WildcardCardType.NonLeaderUnit,
                    zoneFilter: WildcardZoneName.AnyArena,
                    cardCondition: (card) => card.hasCost() && card.cost === ifYouDoContext.target.printedCost,
                    immediateEffect: AbilityHelper.immediateEffects.returnToHand()
                }
            })
        });
    }
}

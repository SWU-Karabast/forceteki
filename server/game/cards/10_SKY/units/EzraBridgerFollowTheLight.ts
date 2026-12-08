import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import { WildcardCardType, WildcardZoneName } from '../../../core/Constants';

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
            immediateEffect: AbilityHelper.immediateEffects.discardCardsFromOwnHand((context) => ({
                cardTypeFilter: WildcardCardType.Any,
                target: context.player,
                amount: 1
            })),
            ifYouDo: (ifYouDoContext) => ({
                title: 'Return a non-leader unit that costs the same as the discarded card to its owner\'s hand',
                targetResolver: {
                    activePromptTitle: `Return a non-leader unit that costs ${ifYouDoContext.events[0]?.card?.printedCost} to its owner's hand`,
                    cardTypeFilter: WildcardCardType.NonLeaderUnit,
                    zoneFilter: WildcardZoneName.AnyArena,
                    cardCondition: (card) => card.hasCost() && card.cost === ifYouDoContext.events[0]?.card?.printedCost,
                    immediateEffect: AbilityHelper.immediateEffects.returnToHand()
                }
            })
        });
    }
}

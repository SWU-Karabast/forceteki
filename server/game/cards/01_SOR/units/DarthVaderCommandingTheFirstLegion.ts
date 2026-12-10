import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import { Aspect } from '../../../core/Constants';
import type { Card } from '../../../core/card/Card';
import { Contract } from '../../../core/utils/Contract';
import { TextHelper } from '../../../core/utils/TextHelper';
import type { ICardStateGetter } from '../../../core/lki/CardStateGetter';

export default class DarthVaderCommandingTheFirstLegion extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: '8506660490',
            internalName: 'darth-vader#commanding-the-first-legion'
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addWhenPlayedAbility({
            title: `Search the top 10 cards of your deck for any number of ${TextHelper.Villainy} units with combined cost 3 or less and play each of them for free`,
            immediateEffect: AbilityHelper.immediateEffects.playMultipleCardsFromDeck({
                activePromptTitle: `Choose any number of ${TextHelper.Villainy} units with combined cost 3 or less to play for free`,
                searchCount: 10,
                selectCount: 10,
                canChooseFewer: true,
                cardCondition: (card) => card.isUnit() && card.hasSomeAspect(Aspect.Villainy),
                multiSelectCondition: (card, currentlySelectedCards) => this.costSum(currentlySelectedCards.concat(card), cardStates) <= 3
            })
        });
    }

    private costSum(cards: Card[], cardStates: ICardStateGetter): number {
        let costSum = 0;
        for (const card of cards) {
            Contract.assertTrue(cardStates.getLastKnownProperties(card).isUnit());
            costSum += cardStates.getLastKnownProperties(card).asUnit().cost;
        }
        return costSum;
    }
}

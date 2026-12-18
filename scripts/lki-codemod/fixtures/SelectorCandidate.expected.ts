// A selector's candidate is read on the current view (D-38), through one local, and `cardStates` is added to the
// setup method with its import.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../core/card/NonLeaderUnitCard';
import { RelativePlayer, ZoneName } from '../../core/Constants';
import type { ICardStateGetter } from '../../core/lki/CardStateGetter';

export default class SelectorCandidate extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return { id: 'fixture-selector-candidate', internalName: 'fixture-selector-candidate' };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addWhenPlayedAbility({
            title: 'Return a unit that costs 2 or less from your discard pile to your hand',
            targetResolver: {
                controller: RelativePlayer.Self,
                zoneFilter: ZoneName.Discard,
                cardCondition: (card) => {
                    const currentCard = cardStates.getCurrentProperties(card);
                    return currentCard.isUnit() && currentCard.cost <= 2;
                },
                immediateEffect: AbilityHelper.immediateEffects.returnToHand()
            }
        });
    }
}

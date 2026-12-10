// A selector's candidate is read directly, as the card it is now (D-38), so the codemod leaves it as it is and adds
// no `cardStates` to the setup method.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../core/card/NonLeaderUnitCard';
import { RelativePlayer, ZoneName } from '../../core/Constants';

export default class SelectorCandidate extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return { id: 'fixture-selector-candidate', internalName: 'fixture-selector-candidate' };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addWhenPlayedAbility({
            title: 'Return a unit that costs 2 or less from your discard pile to your hand',
            targetResolver: {
                controller: RelativePlayer.Self,
                zoneFilter: ZoneName.Discard,
                cardCondition: (card) => card.isUnit() && card.cost <= 2,
                immediateEffect: AbilityHelper.immediateEffects.returnToHand()
            }
        });
    }
}

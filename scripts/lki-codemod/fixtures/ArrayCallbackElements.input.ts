// The element parameters of a callback over a zone's cards are candidates (F2) wherever they come: the second
// parameter of a reduction, after its accumulator, and both parameters of a sort. A candidate is read directly
// (D-38), so the codemod leaves them as they are.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../core/card/NonLeaderUnitCard';

export default class ArrayCallbackElements extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return { id: 'fixture-array-callback-elements', internalName: 'fixture-array-callback-elements' };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addWhenPlayedAbility({
            title: 'Deal damage equal to the total power of your units to the most expensive enemy unit',
            immediateEffect: AbilityHelper.immediateEffects.damage((context) => ({
                amount: context.player.getArenaUnits().reduce((total, unit) => total + unit.getPower(), 0),
                target: context.player.opponent.getArenaUnits().sort((a, b) => b.cost - a.cost)[0]
            }))
        });
    }
}

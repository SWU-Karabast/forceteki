// A characteristic read goes to the last-known view (D-37). `getPower()` becomes `power`, behind the in-play guard,
// asserted so that a read which throws today still throws.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../core/card/NonLeaderUnitCard';
import type { ICardStateGetter } from '../../core/lki/CardStateGetter';

export default class WhenDefeatedPower extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return { id: 'fixture-when-defeated-power', internalName: 'fixture-when-defeated-power' };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addWhenDefeatedAbility({
            title: 'Deal damage equal to this unit\'s power to a unit',
            targetResolver: {
                immediateEffect: AbilityHelper.immediateEffects.damage((context) => ({ amount: cardStates.getLastKnownProperties(context.source).asUnit()
                    .asInPlay().power }))
            }
        });
    }
}

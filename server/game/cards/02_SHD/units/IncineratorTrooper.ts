import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import type { ICardStateGetter } from '../../../core/lki/CardStateGetter';

export default class IncineratorTrooper extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: '4328408486',
            internalName: 'incinerator-trooper',
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addConstantAbility({
            title: 'While attacking, this unit deals combat damage before the defender.',
            condition: (context) => cardStates.getCurrentProperties(context.source).asUnit()
                .isAttacking(),
            ongoingEffect: AbilityHelper.ongoingEffects.dealsCombatDamageFirst(),
        });
    }
}

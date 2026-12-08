import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';

export default class MaceWinduDoubleWhammy extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: 'mace-windu#double-whammy-id',
            internalName: 'mace-windu#double-whammy',
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, abilityHelper: IAbilityHelper) {
        registrar.addOnAttackAbility({
            title: 'If this unit is attacking a unit, double his power for this attack',
            immediateEffect: abilityHelper.immediateEffects.conditional({
                condition: (context) => context.event.attack.targetIsUnit(),
                onTrue: abilityHelper.immediateEffects.forThisAttackCardEffect((context) => ({
                    target: context.source,
                    effect: abilityHelper.ongoingEffects.modifyStats({
                        power: context.source.getPower(),
                        hp: 0
                    }),
                })),
            })
        });
    }
}

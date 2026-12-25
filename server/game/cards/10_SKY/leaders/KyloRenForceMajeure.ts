import type { IAbilityHelper } from '../../../AbilityHelper';
import type {
    ILeaderUnitAbilityRegistrar,
    ILeaderUnitLeaderSideAbilityRegistrar
} from '../../../core/card/AbilityRegistrationInterfaces';
import { LeaderUnitCard } from '../../../core/card/LeaderUnitCard';

export default class KyloRenForceMajeure extends LeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: 'kylo-ren#force-majeure-id',
            internalName: 'kylo-ren#force-majeure',
        };
    }

    protected override setupLeaderSideAbilities(registrar: ILeaderUnitLeaderSideAbilityRegistrar, abilityHelper: IAbilityHelper): void {
        registrar.addActionAbility({
            title: 'Attack with a unit. For this attack, it deals combat damage equal to its remaining HP instead of its power',
            cost: [abilityHelper.costs.abilityActivationResourceCost(1), abilityHelper.costs.exhaustSelf()],
            initiateAttack: {
                attackerLastingEffects: {
                    effect: abilityHelper.ongoingEffects.dealsCombatDamageEqualToRemainingHp()
                }
            }
        });
    }

    protected override setupLeaderUnitSideAbilities(registrar: ILeaderUnitAbilityRegistrar, abilityHelper: IAbilityHelper): void {
        registrar.addTriggeredAbility({
            title: 'Deal combat damage equal to its remaining HP instead of its power',
            contextTitle: (context) => `Have ${context.event.attack.attacker.title} deal combat damage equal to its remaining HP instead of its power`,
            when: {
                onAttackDeclared: (event, context) => event.attack.attacker.controller === context.player
            },
            optional: true,
            immediateEffect: abilityHelper.immediateEffects.forThisAttackCardEffect((context) => ({
                target: context.event.attack.attacker,
                effect: abilityHelper.ongoingEffects.dealsCombatDamageEqualToRemainingHp()
            }))
        });
    }
}

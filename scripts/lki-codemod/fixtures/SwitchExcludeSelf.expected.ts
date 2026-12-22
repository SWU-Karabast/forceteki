// `x !== context.source`, as the whole or the first condition of a callback whose props take `excludeSelf` (a target
// resolver's or a select cost's `cardCondition`, a constant ability's `matchTarget`, an attack's `attackerCondition`),
// becomes `excludeSelf: true`, written either way round. A context parameter it leaves unused goes. Where the
// comparison is not the first condition, it becomes `!is()`.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../core/card/NonLeaderUnitCard';
import { RelativePlayer, Trait, WildcardCardType } from '../../core/Constants';

export default class SwitchExcludeSelf extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return { id: 'fixture-switch-exclude-self', internalName: 'fixture-switch-exclude-self' };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addWhenPlayedAbility({
            title: 'Give an Experience token to another unit',
            targetResolver: {
                cardTypeFilter: WildcardCardType.Unit,
                excludeSelf: true,
                immediateEffect: AbilityHelper.immediateEffects.giveExperience()
            }
        });

        registrar.addOnAttackAbility({
            title: 'Give a Shield token to another Rebel unit',
            targetResolver: {
                cardTypeFilter: WildcardCardType.Unit,
                excludeSelf: true,
                cardCondition: (cardCurrent) => cardCurrent.hasSomeTrait(Trait.Rebel),
                immediateEffect: AbilityHelper.immediateEffects.giveShield()
            }
        });

        registrar.addWhenDefeatedAbility({
            title: 'Ready another unit you control',
            targetResolver: {
                cardTypeFilter: WildcardCardType.Unit,
                excludeSelf: true,
                cardCondition: (cardCurrent, context) => cardCurrent.controller === context.player,
                immediateEffect: AbilityHelper.immediateEffects.ready()
            }
        });

        registrar.addActionAbility({
            title: 'Defeat another friendly unit to deal 2 damage to a unit',
            cost: AbilityHelper.costs.defeat({
                cardTypeFilter: WildcardCardType.Unit,
                controller: RelativePlayer.Self,
                excludeSelf: true
            }),
            targetResolver: {
                cardTypeFilter: WildcardCardType.Unit,
                cardCondition: (cardCurrent, context) => cardCurrent.hasSomeTrait(Trait.Vehicle) && !cardCurrent.is(context.source),
                immediateEffect: AbilityHelper.immediateEffects.damage({ amount: 2 })
            }
        });

        registrar.addConstantAbility({
            title: 'Other friendly Vehicle units get +1/+0',
            targetController: RelativePlayer.Self,
            excludeSelf: true,
            matchTarget: (cardCurrent) => cardCurrent.hasSomeTrait(Trait.Vehicle),
            ongoingEffect: AbilityHelper.ongoingEffects.modifyStats({ power: 1, hp: 0 })
        });

        registrar.addWhenAttackEndsAbility({
            title: 'Attack with another unit',
            optional: true,
            initiateAttack: {
                excludeSelf: true
            }
        });
    }
}

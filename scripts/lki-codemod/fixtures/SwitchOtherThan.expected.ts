// `x !== context.source`, as a selector's whole `cardCondition` or as its first condition, becomes the selector's
// `otherThan` (a target resolver's, or a select cost's), written either way round. A context parameter it leaves
// unused goes. Where the props take no `otherThan` (a constant ability's `matchTarget`), or the comparison is not the
// first condition, it becomes `!is()`.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../core/card/NonLeaderUnitCard';
import { RelativePlayer, Trait, WildcardCardType } from '../../core/Constants';

export default class SwitchOtherThan extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return { id: 'fixture-switch-other-than', internalName: 'fixture-switch-other-than' };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addWhenPlayedAbility({
            title: 'Give an Experience token to another unit',
            targetResolver: {
                cardTypeFilter: WildcardCardType.Unit,
                otherThan: (context) => context.source,
                immediateEffect: AbilityHelper.immediateEffects.giveExperience()
            }
        });

        registrar.addOnAttackAbility({
            title: 'Give a Shield token to another Rebel unit',
            targetResolver: {
                cardTypeFilter: WildcardCardType.Unit,
                otherThan: (context) => context.source,
                cardCondition: (currentCard) => currentCard.hasSomeTrait(Trait.Rebel),
                immediateEffect: AbilityHelper.immediateEffects.giveShield()
            }
        });

        registrar.addWhenDefeatedAbility({
            title: 'Ready another unit you control',
            targetResolver: {
                cardTypeFilter: WildcardCardType.Unit,
                otherThan: (context) => context.source,
                cardCondition: (currentCard, context) => currentCard.controller === context.player,
                immediateEffect: AbilityHelper.immediateEffects.ready()
            }
        });

        registrar.addActionAbility({
            title: 'Defeat another friendly unit to deal 2 damage to a unit',
            cost: AbilityHelper.costs.defeat({
                cardTypeFilter: WildcardCardType.Unit,
                controller: RelativePlayer.Self,
                otherThan: (context) => context.source
            }),
            targetResolver: {
                cardTypeFilter: WildcardCardType.Unit,
                cardCondition: (currentCard, context) => currentCard.hasSomeTrait(Trait.Vehicle) && !currentCard.is(context.source),
                immediateEffect: AbilityHelper.immediateEffects.damage({ amount: 2 })
            }
        });

        registrar.addConstantAbility({
            title: 'Other friendly Vehicle units get +1/+0',
            targetController: RelativePlayer.Self,
            matchTarget: (currentCard, context) => !currentCard.is(context.source) && currentCard.hasSomeTrait(Trait.Vehicle),
            ongoingEffect: AbilityHelper.ongoingEffects.modifyStats({ power: 1, hp: 0 })
        });
    }
}

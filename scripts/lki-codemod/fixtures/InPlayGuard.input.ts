// An `isInPlay()` that guards in-play stats read from the last-known view becomes that view's `wasInPlay()`; an
// `isInPlay()` that asks whether the card is in play now stays a presence read on the current view.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../core/card/NonLeaderUnitCard';

export default class InPlayGuard extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return { id: 'fixture-in-play-guard', internalName: 'fixture-in-play-guard' };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addWhenDefeatedAbility({
            title: 'Deal damage equal to this unit\'s power to a unit',
            targetResolver: {
                immediateEffect: AbilityHelper.immediateEffects.damage((context) => ({
                    amount: context.source.isInPlay() ? context.source.getPower() : 0
                }))
            }
        });

        registrar.addOnAttackAbility({
            title: 'If this unit is still in play, give it a Shield token',
            immediateEffect: AbilityHelper.immediateEffects.conditional({
                condition: (context) => context.source.isInPlay(),
                onTrue: AbilityHelper.immediateEffects.giveShield()
            })
        });
    }
}

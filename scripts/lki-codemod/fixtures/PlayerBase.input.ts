// A player's base is always there, so its local is made without a check. Its type says it is a base, which has no
// assertion of its own on the views, so `damage` is reached with `canBeDamaged()`.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../core/card/NonLeaderUnitCard';

export default class PlayerBase extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return { id: 'fixture-player-base', internalName: 'fixture-player-base' };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addOnAttackAbility({
            title: 'If your base has 5 or more damage on it, heal 2 damage from it',
            immediateEffect: AbilityHelper.immediateEffects.conditional({
                condition: (context) => context.player.base.damage >= 5,
                onTrue: AbilityHelper.immediateEffects.heal((context) => ({ amount: 2, target: context.player.base }))
            })
        });
    }
}

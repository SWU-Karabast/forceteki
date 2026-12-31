// A player's base is always there, so its local is made at the top of the function without a check, though both its
// reads sit behind a short circuit. Its type says it is a base, whose views have a base's members, so `damage` needs
// no narrowing.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../core/card/NonLeaderUnitCard';
import type { ICardStateGetter } from '../../core/lki/CardStateGetter';

export default class PlayerBase extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return { id: 'fixture-player-base', internalName: 'fixture-player-base' };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addOnAttackAbility({
            title: 'If you have the initiative and your base has 5 to 9 damage on it, heal 2 damage from it',
            immediateEffect: AbilityHelper.immediateEffects.conditional({
                condition: (context) => {
                    const baseLki = cardStates.getLastKnownProperties(context.player.base);
                    return context.player.hasInitiative() && baseLki.damage >= 5 && baseLki.damage < 10;
                },
                onTrue: AbilityHelper.immediateEffects.heal((context) => ({ amount: 2, target: context.player.base }))
            })
        });
    }
}

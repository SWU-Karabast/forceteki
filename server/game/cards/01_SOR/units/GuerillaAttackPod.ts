import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import type { ICardStateGetter } from '../../../core/lki/CardStateGetter';

export default class GuerillaAttackPod extends NonLeaderUnitCard {
    protected override getImplementationId () {
        return {
            id: '5335160564',
            internalName: 'guerilla-attack-pod'
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addWhenPlayedAbility({
            title: 'If a base has 15 or more damage on it, ready this unit',
            immediateEffect: AbilityHelper.immediateEffects.conditional({
                condition: (context) => {
                    const lastKnownBase = cardStates.getLastKnownProperties(context.player.base);
                    const lastKnownOpponentBase = cardStates.getLastKnownProperties(context.player.opponent.base);
                    return (lastKnownBase.canBeDamaged() && lastKnownBase.damage >= 15) || (lastKnownOpponentBase.canBeDamaged() && lastKnownOpponentBase.damage >= 15);
                },
                onTrue: AbilityHelper.immediateEffects.ready((context) => ({ target: context.source })),
            })
        });
    }
}

import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import type { ICardStateGetter } from '../../../core/lki/CardStateGetter';

export default class FollowerOfTheWay extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: '4511413808',
            internalName: 'follower-of-the-way'
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addConstantAbility({
            title: 'While this unit is upgraded, it gets +1/+1',
            condition: (context) => cardStates.getLastKnownProperties(context.source).asUnit()
                .asInPlay()
                .isUpgraded(),
            ongoingEffect: AbilityHelper.ongoingEffects.modifyStats({ power: 1, hp: 1 })
        });
    }
}

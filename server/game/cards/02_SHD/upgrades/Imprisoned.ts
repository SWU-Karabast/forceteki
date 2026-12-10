import type { IAbilityHelper } from '../../../AbilityHelper';
import type { IUpgradeAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { UpgradeCard } from '../../../core/card/UpgradeCard';
import type { ICardStateGetter } from '../../../core/lki/CardStateGetter';

export default class Imprisoned extends UpgradeCard {
    protected override getImplementationId() {
        return {
            id: '1368144544',
            internalName: 'imprisoned',
        };
    }

    public override setupCardAbilities(registrar: IUpgradeAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.setAttachCondition((context) => cardStates.getLastKnownProperties(context.attachTarget).isNonLeaderUnit());

        registrar.addConstantAbilityTargetingAttached({
            title: 'Attached unit loses its current abilities and can\'t gain abilities',
            ongoingEffect: AbilityHelper.ongoingEffects.loseAllAbilities()
        });
    }
}

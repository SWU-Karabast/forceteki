import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import { ZoneName, RelativePlayer, TargetMode } from '../../../core/Constants';

export default class IntimidatorCitadelOverwatch extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: '2038476769',
            internalName: 'intimidator#citadel-overwatch'
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addWhenPlayedAbility({
            title: 'Return up any number of friendly resources to their owners’ hands. For each resource returned this way, create a credit token',
            targetResolver: {
                mode: TargetMode.Unlimited,
                canChooseNoCards: true,
                zoneFilter: ZoneName.Resource,
                controller: RelativePlayer.Self,
                immediateEffect: AbilityHelper.immediateEffects.returnToHand()
            },
            // nothing is returned if the player has no resources or chooses none
            ifYouDo: (ifYouDoContext) => ({
                title: `Create ${ifYouDoContext.target.length} Credit tokens`,
                immediateEffect: AbilityHelper.immediateEffects.createCreditToken({ amount: ifYouDoContext.target.length }),
            })
        });
    }
}
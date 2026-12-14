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
            then: (thenContext) => {
                // no target when the player has no resources to choose from
                const returnedCount = thenContext.target?.length ?? 0;

                return {
                    title: `Create ${returnedCount} Credit tokens`,
                    thenCondition: () => returnedCount > 0,
                    immediateEffect: AbilityHelper.immediateEffects.createCreditToken({ amount: returnedCount }),
                };
            }
        });
    }
}
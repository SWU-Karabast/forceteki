import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import { RelativePlayer, WildcardCardType } from '../../../core/Constants';

export default class SupportingUatt extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: 'supporting-uatt-id',
            internalName: 'supporting-uatt',
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addWhenPlayedAbility({
            title: 'Heal up to 5 damage from among friendly units',
            immediateEffect: AbilityHelper.immediateEffects.distributeHealingAmong({
                amountToDistribute: 5,
                controller: RelativePlayer.Self,
                cardTypeFilter: WildcardCardType.Unit,
                canChooseNoTargets: true,
            }),
        });
    }
}

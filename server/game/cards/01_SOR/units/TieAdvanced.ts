import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import { RelativePlayer, Trait } from '../../../core/Constants';
import { TextHelper } from '../../../core/utils/TextHelper';

export default class TieAdvanced extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: '4092697474',
            internalName: 'tie-advanced',
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addWhenPlayedAbility({
            title: `Give 2 Experience tokens to a friendly ${TextHelper.Trait.Imperial} unit`,
            targetResolver: {
                controller: RelativePlayer.Self,
                excludeSource: true,
                cardCondition: (card) => card.hasSomeTrait(Trait.Imperial),
                immediateEffect: AbilityHelper.immediateEffects.giveExperience({ amount: 2 })
            }
        });
    }
}

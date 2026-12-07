import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import { Trait, WildcardCardType } from '../../../core/Constants';
import { TextHelper } from '../../../core/utils/TextHelper';

export default class LukeSkywalkerLikeMyFatherBeforeMe extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: 'luke-skywalker#like-my-father-before-me-id',
            internalName: 'luke-skywalker#like-my-father-before-me',
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addWhenPlayedAbility({
            title: `Inherit ${TextHelper.Trait.Jedi} to defeat a non-leader unit`,
            immediateEffect: AbilityHelper.immediateEffects.inherit({ trait: Trait.Jedi }),
            ifYouDo: {
                title: 'Defeat a non-leader unit',
                targetResolver: {
                    cardTypeFilter: WildcardCardType.NonLeaderUnit,
                    immediateEffect: AbilityHelper.immediateEffects.defeat()
                }
            }
        });
    }
}

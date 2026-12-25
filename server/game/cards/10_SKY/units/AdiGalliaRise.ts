import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import { KeywordName, RelativePlayer, WildcardCardType } from '../../../core/Constants';
import { TextHelper } from '../../../core/utils/TextHelper';

export default class AdiGalliaRise extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: 'adi-gallia#rise-id',
            internalName: 'adi-gallia#rise',
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addWhenPlayedAbility({
            title: `Give a friendly unit ${TextHelper.Raid(3)} or ${TextHelper.Overwhelm} for this phase`,
            immediateEffect: AbilityHelper.immediateEffects.selectChoice({
                activePromptTitle: 'Choose a keyword to give to a friendly unit',
                choices: {
                    [TextHelper.Raid(3)]: AbilityHelper.immediateEffects.selectCard({
                        activePromptTitle: `Choose a friendly unit to give ${TextHelper.Raid(3)}`,
                        controller: RelativePlayer.Self,
                        cardTypeFilter: WildcardCardType.Unit,
                        immediateEffect: AbilityHelper.immediateEffects.forThisPhaseCardEffect({
                            effect: AbilityHelper.ongoingEffects.gainKeyword({ keyword: KeywordName.Raid, amount: 3 }),
                            title: `Give a friendly unit ${TextHelper.Raid(3)} for this phase`
                        })
                    }),
                    [TextHelper.Overwhelm]: AbilityHelper.immediateEffects.selectCard({
                        activePromptTitle: `Choose a friendly unit to give ${TextHelper.Overwhelm}`,
                        controller: RelativePlayer.Self,
                        cardTypeFilter: WildcardCardType.Unit,
                        immediateEffect: AbilityHelper.immediateEffects.forThisPhaseCardEffect({
                            effect: AbilityHelper.ongoingEffects.gainKeyword(KeywordName.Overwhelm),
                            title: `Give a friendly unit ${TextHelper.Overwhelm} for this phase`
                        })
                    })
                }
            })
        });
    }
}

import type { IAbilityHelper } from '../../../AbilityHelper';
import type { IUpgradeAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { UpgradeCard } from '../../../core/card/UpgradeCard';
import { CardType, KeywordName, WildcardCardType, WildcardRelativePlayer } from '../../../core/Constants';
import { TextHelper } from '../../../core/utils/TextHelper';
import type { ICardStateGetter } from '../../../core/lki/CardStateGetter';

export default class TopTarget extends UpgradeCard {
    protected override getImplementationId() {
        return {
            id: '4282425335',
            internalName: 'top-target',
        };
    }

    public override setupCardAbilities(registrar: IUpgradeAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addGainKeywordTargetingAttached({
            keyword: KeywordName.Bounty,
            ability: {
                title: `Heal 4 damage from a unit or base. If the ${TextHelper.Bounty} unit is unique, heal 6 damage instead.`,
                targetResolver: {
                    controller: WildcardRelativePlayer.Any,
                    cardTypeFilter: [CardType.Base, WildcardCardType.Unit],
                    immediateEffect: AbilityHelper.immediateEffects.heal((context) => ({ amount: cardStates.getLastKnownProperties(context.source).unique ? 6 : 4 })),
                }
            }
        });
    }
}

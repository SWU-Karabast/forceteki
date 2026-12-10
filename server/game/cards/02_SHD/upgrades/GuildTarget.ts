import type { IAbilityHelper } from '../../../AbilityHelper';
import type { IUpgradeAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { UpgradeCard } from '../../../core/card/UpgradeCard';
import { CardType, KeywordName } from '../../../core/Constants';
import { TextHelper } from '../../../core/utils/TextHelper';
import type { ICardStateGetter } from '../../../core/lki/CardStateGetter';

export default class GuildTarget extends UpgradeCard {
    protected override getImplementationId() {
        return {
            id: '2740761445',
            internalName: 'guild-target',
        };
    }

    public override setupCardAbilities(registrar: IUpgradeAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addGainKeywordTargetingAttached({
            keyword: KeywordName.Bounty,
            ability: {
                title: `Deal 2 damage to a base. If the ${TextHelper.Bounty} unit is unique, deal 3 damage instead`,
                targetResolver: {
                    cardTypeFilter: CardType.Base,
                    immediateEffect: AbilityHelper.immediateEffects.damage((context) => ({ amount: cardStates.getLastKnownProperties(context.source).unique ? 3 : 2 })),
                }
            }
        });
    }
}

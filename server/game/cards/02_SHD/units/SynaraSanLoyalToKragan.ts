import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import { CardType, KeywordName } from '../../../core/Constants';
import { TextHelper } from '../../../core/utils/TextHelper';
import type { ICardStateGetter } from '../../../core/lki/CardStateGetter';

export default class SynaraSanLoyalToKragan extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: '0252207505',
            internalName: 'synara-san#loyal-to-kragan',
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addConstantAbility({
            title: `When this unit is exhausted, it gains '${TextHelper.Bounty} - Deal 5 damage to a base'`,
            condition: (context) => cardStates.getLastKnownProperties(context.source).asUnit()
                .asInPlay().exhausted,
            ongoingEffect: AbilityHelper.ongoingEffects.gainKeyword({
                keyword: KeywordName.Bounty,
                ability: {
                    title: 'Deal 5 damage to a base',
                    immediateEffect: AbilityHelper.immediateEffects.selectCard({
                        cardTypeFilter: CardType.Base,
                        immediateEffect: AbilityHelper.immediateEffects.damage({ amount: 5 })
                    })
                }
            })
        });
    }
}

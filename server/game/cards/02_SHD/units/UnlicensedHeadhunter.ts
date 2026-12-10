import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import { KeywordName } from '../../../core/Constants';
import { TextHelper } from '../../../core/utils/TextHelper';
import type { ICardStateGetter } from '../../../core/lki/CardStateGetter';

export default class UnlicensedHeadhunter extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: '2965702252',
            internalName: 'unlicensed-headhunter',
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addConstantAbility({
            title: `When this unit is exhausted, it gains '${TextHelper.Bounty} - Heal 5 damage from your base'`,
            condition: (context) => cardStates.getLastKnownProperties(context.source).asUnit()
                .asInPlay().exhausted,
            ongoingEffect: AbilityHelper.ongoingEffects.gainKeyword({
                keyword: KeywordName.Bounty,
                ability: {
                    title: 'Heal 5 damage from your base',
                    immediateEffect: AbilityHelper.immediateEffects.heal(
                        (context) => ({ target: context.player.base, amount: 5 })
                    )
                }
            })
        });
    }
}

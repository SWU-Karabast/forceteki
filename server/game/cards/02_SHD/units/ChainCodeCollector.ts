import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import { KeywordName } from '../../../core/Constants';
import { TextHelper } from '../../../core/utils/TextHelper';
import type { ICardStateGetter } from '../../../core/lki/CardStateGetter';

export default class ChainCodeCollector extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: '7171636330',
            internalName: 'chain-code-collector'
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addOnAttackAbility({
            title: `If the defender has a ${TextHelper.Bounty}, it gets –4/–0 for this attack`,
            immediateEffect: AbilityHelper.immediateEffects.conditional({
                condition: (context) => context.event.attack.targetIsUnit((card) => cardStates.getLastKnownProperties(card).hasSomeKeyword(KeywordName.Bounty)),
                onTrue: AbilityHelper.immediateEffects.forThisAttackCardEffect((context) => ({
                    target: context.event.attack.getSingleTarget(),
                    effect: AbilityHelper.ongoingEffects.modifyStats({ power: -4, hp: 0 }),
                })),
            })
        });
    }
}

import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import { KeywordName } from '../../../core/Constants';
import { TextHelper } from '../../../core/utils/TextHelper';
import type { ICardStateGetter } from '../../../core/lki/CardStateGetter';

export default class FirstLegionSnowtrooper extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: '4619930426',
            internalName: 'first-legion-snowtrooper',
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addConstantAbility({
            title: `While attacking a damaged unit, this unit gets +2/+0 and gains ${TextHelper.Overwhelm}.`,
            condition: (context) => {
                const sourceCardCurrent = cardStates.getCurrentProperties(context.source);
                return sourceCardCurrent.asUnit().isAttacking() && sourceCardCurrent.asUnit().activeAttack?.targetIsUnit((card) => cardStates.getLastKnownProperties(card).asUnit()
                    .asInPlay().damage > 0);
            },
            ongoingEffect: [AbilityHelper.ongoingEffects.gainKeyword(KeywordName.Overwhelm), AbilityHelper.ongoingEffects.modifyStats({ power: 2, hp: 0 })],
        });
    }
}

import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import { KeywordName } from '../../../core/Constants';
import { TextHelper } from '../../../core/utils/TextHelper';

export default class DarthVaderFueledByHate extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: 'darth-vader#fueled-by-hate-id',
            internalName: 'darth-vader#fueled-by-hate',
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, abilityHelper: IAbilityHelper) {
        registrar.addConstantAbility({
            title: 'This unit gets +2/+0 for each card named Anakin Skywalker in your discard pile',
            ongoingEffect: abilityHelper.ongoingEffects.modifyStats((target) => ({
                power: 2 * target.controller.discardZone.getCards({ condition: (card) => card.title === 'Anakin Skywalker' }).length,
                hp: 0
            }))
        });

        registrar.addConstantAbility({
            title: `While this unit has 10 or more power, he gains ${TextHelper.Saboteur}`,
            condition: (context) => context.source.getPower() >= 10,
            ongoingEffect: abilityHelper.ongoingEffects.gainKeyword(KeywordName.Saboteur)
        });
    }
}

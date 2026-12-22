// A cost adjuster's `match` is a selector callback (D-38): the card being played is its candidate, which is read
// directly, so the codemod leaves it as it is.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../core/card/NonLeaderUnitCard';
import { CardType, Trait } from '../../core/Constants';

export default class CostAdjusterMatch extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return { id: 'fixture-cost-adjuster-match', internalName: 'fixture-cost-adjuster-match' };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addConstantAbility({
            title: 'Each Trick event you play costs 1 less',
            ongoingEffect: AbilityHelper.ongoingEffects.decreaseCost({
                amount: 1,
                cardTypeFilter: CardType.Event,
                match: (card) => card.hasSomeTrait(Trait.Trick)
            })
        });
    }
}

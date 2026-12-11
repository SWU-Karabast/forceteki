// `card.isUpgrade()` narrows the live card for `card.parentCard`, which stays live (F7). Rewriting the guard would
// lose that narrowing, so the guard stays on the card and the function's other reads are rewritten.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../core/card/NonLeaderUnitCard';

export default class KeptGuard extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return { id: 'fixture-kept-guard', internalName: 'fixture-kept-guard' };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addWhenPlayedAbility({
            title: 'Defeat an upgrade that costs 2 or less attached to this unit',
            targetResolver: {
                cardCondition: (card, context) => card.isUpgrade() && card.parentCard === context.source && card.cost <= 2,
                immediateEffect: AbilityHelper.immediateEffects.defeat()
            }
        });
    }
}

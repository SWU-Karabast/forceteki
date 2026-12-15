import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import { WildcardCardType } from '../../../core/Constants';

export default class C3POImpulseBuy extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: '3544731718',
            internalName: 'c3po#impulse-buy',
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, abilityHelper: IAbilityHelper) {
        registrar.addActionAbility({
            title: 'Give an Experience token to another unit. Then, if it has 6 or more power, draw a card',
            cost: abilityHelper.costs.exhaustSelf(),
            targetResolver: {
                cardTypeFilter: WildcardCardType.Unit,
                cardCondition: (card, context) => card !== context.source,
                immediateEffect: abilityHelper.immediateEffects.giveExperience()
            },
            then: (thenContext) => ({
                title: 'If that unit has 6 or more power, draw a card',
                // no target when no other unit is in play: the action window checks this before C-3PO is used, and it is
                // checked again after the cost is paid when the action is used anyway
                thenCondition: (thenContext) => thenContext.target != null && thenContext.target.getPower() >= 6,
                immediateEffect: abilityHelper.immediateEffects.draw()
            }),
        });
    }
}
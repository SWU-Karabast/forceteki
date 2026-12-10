import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';

export default class AnakinSkywalkerSmallFry extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: 'anakin-skywalker#small-fry-id',
            internalName: 'anakin-skywalker#small-fry',
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addWhenPlayedAbility({
            title: 'Give an Experience token to this unit',
            immediateEffect: AbilityHelper.immediateEffects.conditional({
                condition: (context) => context.player.hasSomeArenaUnit({
                    otherThan: context.source,
                    condition: (card) => card.unique,
                }),
                onTrue: AbilityHelper.immediateEffects.giveExperience((context) => ({ target: context.source })),
            })
        });
    }
}

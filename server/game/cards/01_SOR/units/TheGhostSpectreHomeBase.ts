import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import { Trait } from '../../../core/Constants';
import { TextHelper } from '../../../core/utils/TextHelper';

export default class TheGhostSpectreHomeBase extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: '6931439330',
            internalName: 'the-ghost#spectre-home-base'
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addTriggeredAbility({
            title: `Give a shield token to another ${TextHelper.Trait.Spectre} unit`,
            when: {
                onAttack: true,
                whenPlayed: true,
            },
            optional: true,
            targetResolver: {
                excludeSource: true,
                cardCondition: (card) => card.hasSomeTrait(Trait.Spectre),
                immediateEffect: AbilityHelper.immediateEffects.giveShield()
            }
        });
    }
}

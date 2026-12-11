import type { IAbilityHelper } from '../../../AbilityHelper';
import type { ILeaderUnitAbilityRegistrar, ILeaderUnitLeaderSideAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { LeaderUnitCard } from '../../../core/card/LeaderUnitCard';
import { RelativePlayer, Trait, WildcardCardType, WildcardRelativePlayer } from '../../../core/Constants';
import { TextHelper } from '../../../core/utils/TextHelper';

export default class HeraSyndullaSpectreTwo extends LeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: '7440067052',
            internalName: 'hera-syndulla#spectre-two',
        };
    }

    private buildHeraAbilityProperties(AbilityHelper: IAbilityHelper) {
        return {
            title: `Ignore the aspect penalty on ${TextHelper.Trait.Spectre} cards you play`,
            targetController: RelativePlayer.Self,
            ongoingEffect: AbilityHelper.ongoingEffects.ignoreAllAspectPenalties({
                cardTypeFilter: WildcardCardType.Playable,
                match: (card) => card.hasSomeTrait(Trait.Spectre)
            })
        };
    }

    protected override setupLeaderSideAbilities(registrar: ILeaderUnitLeaderSideAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addConstantAbility(this.buildHeraAbilityProperties(AbilityHelper));
    }

    protected override setupLeaderUnitSideAbilities(registrar: ILeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addConstantAbility(this.buildHeraAbilityProperties(AbilityHelper));

        registrar.addOnAttackAbility({
            title: 'Give an experience token to another unique unit',
            optional: true,
            targetResolver: {
                controller: WildcardRelativePlayer.Any,
                excludeSource: true,
                cardCondition: (card) => card.unique,
                immediateEffect: AbilityHelper.immediateEffects.giveExperience()
            }
        });
    }
}

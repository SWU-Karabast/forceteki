import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import { AbilityRestriction, Duration, TargetMode } from '../../../core/Constants';
import type { ICardStateGetter } from '../../../core/lki/CardStateGetter';

export default class RegionalGovernor extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: '3503494534',
            internalName: 'regional-governor'
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addWhenPlayedAbility({
            title: 'Name a card',
            targetResolver: {
                mode: TargetMode.DropdownList,
                options: this.game.playableCardTitles,
            },
            then: (thenContext) => ({
                title: `While this unit is in play, opponents can't play ${thenContext.select}`,
                immediateEffect: AbilityHelper.immediateEffects.playerLastingEffect((context) => ({
                    duration: Duration.WhileSourceInPlay,
                    target: context.player.opponent,
                    effect: AbilityHelper.ongoingEffects.playerCannot({
                        cannot: AbilityRestriction.Play,
                        restrictedActionCondition: (context) => cardStates.getLastKnownProperties(context.ability.card).title === thenContext.select,
                    })
                }))
            })
        });
    }
}

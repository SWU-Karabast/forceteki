import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import { RelativePlayer, WildcardCardType } from '../../../core/Constants';

export default class AnakinSkywalkerImTakingHimNow extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: 'anakin-skywalker#im-taking-him-now-id',
            internalName: 'anakin-skywalker#im-taking-him-now',
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, abilityHelper: IAbilityHelper) {
        registrar.addWhenPlayedAbility({
            title: 'Choose one',
            immediateEffect: abilityHelper.immediateEffects.chooseModalEffects({
                amountOfChoices: 1,
                choices: {
                    ['Deal 5 damage to an enemy unit']:
                        abilityHelper.immediateEffects.selectCard({
                            activePromptTitle: 'Deal 5 damage to an enemy unit',
                            cardTypeFilter: WildcardCardType.Unit,
                            controller: RelativePlayer.Opponent,
                            immediateEffect: abilityHelper.immediateEffects.damage({ amount: 5 })
                        }),
                    ['Deal 2 damage to each enemy unit']:
                        abilityHelper.immediateEffects.damage((context) => ({
                            amount: 2,
                            target: context.player.opponent.getArenaUnits()
                        })),
                }
            })
        });
    }
}

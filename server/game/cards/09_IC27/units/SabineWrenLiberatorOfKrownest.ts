import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import { EventName, TargetMode, WildcardCardType } from '../../../core/Constants';

export default class SabineWrenLiberatorOfKrownest extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: '9636502171',
            internalName: 'sabine-wren#liberator-of-krownest',
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addWhenPlayedAbility({
            title: 'Discard 2 cards from a deck. You may deal damage to a unit equal to the difference in those cards\' costs',
            targetResolver: {
                mode: TargetMode.Select,
                choices: ({
                    'Your deck': AbilityHelper.immediateEffects.sequential([
                        AbilityHelper.immediateEffects.discardFromDeck((context) => ({
                            target: context.player,
                            amount: 2
                        }))
                    ]),
                    'Opponent\'s deck': AbilityHelper.immediateEffects.sequential([
                        AbilityHelper.immediateEffects.discardFromDeck((context) => ({
                            target: context.player.opponent,
                            amount: 2
                        }))
                    ])
                })
            },
            ifYouDo: (ifYouDoContext) => {
                const discardedCards = ifYouDoContext.events
                    .filter((event) => event.name === EventName.OnCardDiscarded)
                    .map((event) => event.card);

                const costDiff = discardedCards.length < 2
                    ? null
                    : Math.abs(discardedCards[0].cost - discardedCards[1].cost);

                return {
                    title: `Deal ${costDiff ?? 0} damage to a unit`,
                    optional: true,
                    targetResolver: {
                        cardTypeFilter: WildcardCardType.Unit,
                        immediateEffect: AbilityHelper.immediateEffects.damage(() => (
                            costDiff === null
                                ? { target: null, amount: 0 }
                                : { amount: costDiff }
                        ))
                    }
                };
            },
        });
    }
}
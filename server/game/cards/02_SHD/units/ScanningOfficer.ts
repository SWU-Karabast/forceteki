import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import { KeywordName, RelativePlayer } from '../../../core/Constants';
import { TextHelper } from '../../../core/utils/TextHelper';

export default class ScanningOfficer extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: '0505904136',
            internalName: 'scanning-officer',
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addWhenPlayedAbility({
            title: `Reveal 3 enemy resources. Defeat each resource with ${TextHelper.Smuggle} that was revealed and replace it with the top card of its controllers deck.`,
            immediateEffect: AbilityHelper.immediateEffects.randomSelection((context) => ({
                // TODO: Improve RandomSelectionSystem so that it can shuffle the resources like getRandomResources does
                // Even if the random selection effectivaly happens in getRandomResources, we use RandomSelectionSystem
                // to ensure that the chat log is correct
                target: context.player.opponent.getRandomResources(context, 3),
                count: Math.min(3, context.player.opponent.resources.length),
                innerSystem: AbilityHelper.immediateEffects.reveal({
                    useDisplayPrompt: true,
                    promptedPlayer: RelativePlayer.Self
                })
            })),
            // nothing is revealed if the opponent has no resources
            ifYouDo: (ifYouDoContext) => ({
                title: `Defeat each resource with ${TextHelper.Smuggle}`,
                ifYouDoCondition: () => ifYouDoContext.events[0].cards.some((card) => card.hasSomeKeyword(KeywordName.Smuggle)),
                immediateEffect: AbilityHelper.immediateEffects.simultaneous(() => {
                    const smuggleCards = ifYouDoContext.events[0].cards.filter((card) => card.hasSomeKeyword(KeywordName.Smuggle));
                    return [
                        AbilityHelper.immediateEffects.defeat({
                            target: smuggleCards
                        }),
                        AbilityHelper.immediateEffects.resourceCard({
                            targetPlayer: RelativePlayer.Opponent,
                            target: ifYouDoContext.player.opponent.getTopCardsOfDeck(smuggleCards.length)
                        })
                    ];
                })
            })
        });
    }
}

import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import { RelativePlayer, WildcardCardType } from '../../../core/Constants';
import { TextHelper } from '../../../core/utils/TextHelper';

export default class AlbrekhSithAlchemist extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: 'albrekh#sith-alchemist-id',
            internalName: 'albrekh#sith-alchemist',
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addWhenPlayedAbility({
            title: `Search the top 8 cards of your deck for an upgrade, reveal it, and draw it. The next copy of that card you play this phase costs ${TextHelper.resource(2)} less`,
            immediateEffect: AbilityHelper.immediateEffects.sequential([
                AbilityHelper.immediateEffects.deckSearch({
                    searchCount: 8,
                    cardCondition: (card) => card.isUpgrade(),
                    selectedCardsImmediateEffect: AbilityHelper.immediateEffects.revealAndDraw({
                        useDisplayPrompt: true,
                        promptedPlayer: RelativePlayer.Opponent
                    })
                }),
                AbilityHelper.immediateEffects.forThisPhasePlayerEffect((context) => ({
                    effect: AbilityHelper.ongoingEffects.decreaseCost({
                        cardTypeFilter: WildcardCardType.Upgrade,
                        match: (card) => {
                            const selectedCard = context.selectedPromptCards?.[0];
                            return selectedCard != null && card.title === selectedCard.title && card.subtitle === selectedCard.subtitle;
                        },
                        amount: 2,
                        limit: AbilityHelper.limit.perGame(1)
                    }),
                    ongoingEffectDescription: `the next copy of that card you play this phase costs ${TextHelper.resource(2)} less`
                }))
            ])
        });
    }
}

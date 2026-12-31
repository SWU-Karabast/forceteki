import type { IAbilityHelper } from '../../../AbilityHelper';
import { EventCard } from '../../../core/card/EventCard';
import type { IEventAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { PhaseName, Trait, WildcardCardType } from '../../../core/Constants';
import { CostAdjustType } from '../../../core/cost/CostAdjuster';
import { TextHelper } from '../../../core/utils/TextHelper';

// LKI migration, temporary: this card creates a delayed effect, which runs in a later action (SC-20), so the
// codemod skips it and its reads of cards stay on the live card. Phase 4 migrates them by hand
// (long-term-project-docs/lki-migration-guide.md, "Files the codemod skips").
// Final form, roughly: each read goes through the getter: `cardStates.getLastKnownProperties(card)` for the card as it was when the effect was created, `cardStates.getCurrentProperties(card)` for the card as it is when the effect runs; phase 4 decides which for each read (SC-20).
export default class TripleDarkRaid extends EventCard {
    protected override getImplementationId() {
        return {
            id: '5696041568',
            internalName: 'triple-dark-raid',
        };
    }

    public override setupCardAbilities(registrar: IEventAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.setEventAbility({
            title: `Search the top 7 cards of your deck for a ${TextHelper.Trait.Vehicle} and play it. It costs ${TextHelper.resource(5)} less and enters play ready. Return it to its owner's hand at the end of the phase`,
            immediateEffect: AbilityHelper.immediateEffects.deckSearch({
                searchCount: 7,
                cardCondition: (card) => card.hasSomeTrait(Trait.Vehicle),
                selectedCardsImmediateEffect: AbilityHelper.immediateEffects.sequential([
                    AbilityHelper.immediateEffects.playCardFromOutOfPlay({
                        adjustCost: { costAdjustType: CostAdjustType.Decrease, amount: 5 },
                        playAsType: WildcardCardType.Any,
                        entersReady: true
                    }),
                    AbilityHelper.immediateEffects.delayedCardEffect({
                        title: 'Return this to its owner\'s hand',
                        when: {
                            onPhaseEnded: (context) => context.phase === PhaseName.Action
                        },
                        immediateEffect: AbilityHelper.immediateEffects.returnToHand()
                    })
                ])
            })
        });
    }
}

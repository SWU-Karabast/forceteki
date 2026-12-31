import type { IAbilityHelper } from '../../../AbilityHelper';
import { EventCard } from '../../../core/card/EventCard';
import type { IEventAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import type { ICardWithCostProperty } from '../../../core/card/propertyMixins/Cost';
import { RelativePlayer, Trait, WildcardCardType } from '../../../core/Constants';

export default class BountyPosting extends EventCard {
    protected override getImplementationId() {
        return {
            id: '6151970296',
            internalName: 'bounty-posting',
        };
    }

    public override setupCardAbilities(registrar: IEventAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.setEventAbility({
            // eslint-disable-next-line forceteki/no-raw-token-text -- "Bounty" here is the Bounty trait, not the Bounty keyword
            title: 'Search your deck for a Bounty upgrade, reveal it, and draw it (shuffle your deck)',
            immediateEffect: AbilityHelper.immediateEffects.deckSearch({
                searchWholeDeck: true,
                cardCondition: (card) => card.isUpgrade() && card.hasSomeTrait(Trait.Bounty),
                selectedCardsImmediateEffect: AbilityHelper.immediateEffects.revealAndDraw({
                    useDisplayPrompt: true,
                    promptedPlayer: RelativePlayer.Opponent
                })
            }),
            ifYouDo: (ifYouDoContext) => ({
                title: 'Play that upgrade (paying its cost)',
                // LKI migration, temporary: `(ifYouDoContext.selectedPromptCards[0] as ICardWithCostProperty).cost` stays on the live card: the rewrite does not compile here.
                // D-40 moves it onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
                // Final form, roughly: `cardStates.getLastKnownProperties(ifYouDoContext.selectedPromptCards[0]).asCosted().cost`.
                ifYouDoCondition: () =>
                    ifYouDoContext.selectedPromptCards.length === 1 &&
                    ifYouDoContext.player.readyResourceCount >= (ifYouDoContext.selectedPromptCards[0] as ICardWithCostProperty).cost,
                optional: true,
                immediateEffect: AbilityHelper.immediateEffects.playCardFromHand({
                    target: ifYouDoContext.selectedPromptCards[0],
                    playAsType: WildcardCardType.Upgrade,
                })
            })
        });
    }
}

import type { IAbilityHelper } from '../../../AbilityHelper';
import { EventCard } from '../../../core/card/EventCard';
import type { IEventAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { TargetMode, Trait, WildcardCardType } from '../../../core/Constants';

export default class ForceThrow extends EventCard {
    protected override getImplementationId() {
        return {
            id: '1705806419',
            internalName: 'force-throw',
        };
    }

    public override setupCardAbilities(registrar: IEventAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.setEventAbility({
            title: 'Choose a player. That player discards a card from their hand',
            targetResolver: {
                mode: TargetMode.Player,
                immediateEffect: AbilityHelper.immediateEffects.discardCardsFromOwnHand({ amount: 1 }),
            },
            ifYouDo: (ifYouDoContext) => ({
                // LKI migration, temporary: `ifYouDoContext.events[0]?.card?.title` and `ifYouDoContext.events[0]?.card?.printedCost` stay on the live card: the codemod cannot tell that `ifYouDoContext.events[0]?.card` is a card.
                // D-40 moves them onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
                // Final form, roughly: `cardStates.getLastKnownProperties(ifYouDoContext.events[0].card).title` and `cardStates.getLastKnownProperties(ifYouDoContext.events[0].card).asCosted().printedCost`, after a test that `ifYouDoContext.events[0].card` is there.
                title: `Deal damage to a unit equal to the cost of ${ifYouDoContext.events[0]?.card?.title} (${ifYouDoContext.events[0]?.card?.printedCost} damage)`,
                ifYouDoCondition: () => ifYouDoContext.player.isTraitInPlay(Trait.Force),
                optional: true,
                targetResolver: {
                    cardTypeFilter: WildcardCardType.Unit,
                    // LKI migration, temporary: `ifYouDoContext.events[0]?.card?.printedCost` stays on the live card: the codemod cannot tell that `ifYouDoContext.events[0]?.card` is a card.
                    // D-40 moves it onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
                    // Final form, roughly: `cardStates.getLastKnownProperties(ifYouDoContext.events[0].card).asCosted().printedCost`, after a test that `ifYouDoContext.events[0].card` is there.
                    immediateEffect: AbilityHelper.immediateEffects.damage({ amount: ifYouDoContext.events[0]?.card?.printedCost ?? 0 })
                }
            })
        });
    }
}

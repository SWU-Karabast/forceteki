import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import type { ICardStateGetter } from '../../../core/lki/CardStateGetter';

export default class DengarTheDemolisher extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: '8031540027',
            internalName: 'dengar#the-demolisher'
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addTriggeredAbility({
            title: 'Deal 1 damage to the upgraded unit',
            when: {
                // LKI migration, temporary: `event.attachTarget?.isUnit()` stays on the live card: the codemod cannot tell that `event.attachTarget` is a card.
                // D-40 moves it onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
                // Final form, roughly: `cardStates.getLastKnownProperties(event.attachTarget).isUnit()`, after a test that `event.attachTarget` is there.
                onCardPlayed: (event, context) =>
                    event.player === context.player &&
                    cardStates.getLastKnownProperties(event.card).isUpgrade() &&
                    event.attachTarget?.isUnit(),
            },
            limit: AbilityHelper.limit.unlimited(),
            optional: true,
            immediateEffect: AbilityHelper.immediateEffects.damage((context) => ({
                amount: 1,
                // LKI migration, temporary: `context.event.card.parentCard` stays on the live card: it is handed to a system, which takes a card.
                // D-40 lets systems take a reference and moves it onto the view (long-term-project-docs/lki-migration-guide.md, "Card-valued members used as cards").
                // Final form, roughly: `cardStates.getLastKnownProperties(context.event.card).asUpgrade().asInPlay().parentCard`.
                target: context.event.card.parentCard
            }))
        });
    }
}

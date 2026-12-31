// Reads of several kinds left on the live card above one property get a note for each kind, in the order of the guide's
// sections, each with its own last line, and reads of one kind and reason share a note: here a card-valued member
// compared with a card, optional chaining the rewrite cannot keep, a member the views do not have, the legacy
// last-known information and two in-play ids, all in one trigger's condition.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { IUpgradeAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import { UpgradeCard } from '../../core/card/UpgradeCard';
import { CardType, Trait } from '../../core/Constants';

export default class NoteOrder extends UpgradeCard {
    protected override getImplementationId() {
        return { id: 'fixture-note-order', internalName: 'fixture-note-order' };
    }

    public override setupCardAbilities(registrar: IUpgradeAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addTriggeredAbility({
            title: 'When the attached Mandalorian leaves play as a basic unit, draw a card',
            when: {
                // LKI migration, temporary: `context.source.parentCard` stays on the live card: it is compared with cards, which a reference never equals.
                // D-40's flip compares references instead (long-term-project-docs/lki-migration-guide.md, "Card-valued members used as cards").
                // Final form, roughly: `cardStates.getLastKnownProperties(context.source).asUpgrade().asInPlay().parentCard`.
                // LKI migration, temporary: `context.source.parentCard?.hasSomeTrait()` stays on the live card: the rewrite cannot keep its optional chaining.
                // D-40 moves it onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
                // Final form, roughly: `cardStates.getCurrentProperties(context.source).isAttached() && cardStates.getLastKnownProperties(cardStates.getLastKnownProperties(context.source).asUpgrade().asInPlay().parentCard).hasSomeTrait(Trait.Mandalorian)`.
                // LKI migration, temporary: `context.source.getTriggeredAbilities()` stays on the live card: the views do not have it.
                // D-40 gives it a member or a getter call before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
                // Final form, roughly: `cardStates.getCurrentProperties(context.source).has…Ability()`.
                // LKI migration, temporary: `event.lastKnownInformation.type` reads the legacy last-known information, which the getter replaces.
                // Phase 4 reads it through the getter instead (long-term-project-docs/lki-migration-guide.md, "The legacy last-known information").
                // Final form, roughly: `cardStates.getLastKnownProperties(event.card).type`.
                // LKI migration, temporary: `context.source.inPlayId` and `event.card.inPlayId` stay on the live card: they tell copies apart by hand, and the views have no in-play id.
                // D-40's flip compares references instead (long-term-project-docs/lki-migration-guide.md, "In-play ids compared by hand").
                // Final form, roughly: `context.source !== event.card`.
                onCardLeavesPlay: (event, context) => context.source.inPlayId !== event.card.inPlayId && event.card === context.source.parentCard &&
                  context.source.parentCard?.hasSomeTrait(Trait.Mandalorian) && event.lastKnownInformation.type === CardType.BasicUnit &&
                  context.source.getTriggeredAbilities().length > 0
            },
            immediateEffect: AbilityHelper.immediateEffects.draw()
        });
    }
}

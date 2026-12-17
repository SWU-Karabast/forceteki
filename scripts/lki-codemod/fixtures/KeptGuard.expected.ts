// `context.source.isUpgrade()` narrows the live card for `context.source.parentCard`, which stays live because it is
// compared as a card (F7). Rewriting the guard would lose that narrowing, so the guard stays on the card and the
// function's other reads are rewritten: here the read through `parentCard` (Boba Fett's Armor's shape).
import type { IAbilityHelper } from '../../AbilityHelper';
import type { IUpgradeAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import { UpgradeCard } from '../../core/card/UpgradeCard';
import { DamageModificationType } from '../../core/Constants';
import type { ICardStateGetter } from '../../core/lki/CardStateGetter';

export default class KeptGuard extends UpgradeCard {
    protected override getImplementationId() {
        return { id: 'fixture-kept-guard', internalName: 'fixture-kept-guard' };
    }

    public override setupCardAbilities(registrar: IUpgradeAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addDamageModificationAbility({
            title: 'If the attached unit is Boba Fett and damage would be dealt to him, prevent 2 of that damage',
            modificationType: DamageModificationType.Reduce,
            amount: 2,
            // LKI migration, temporary: `context.source.isUpgrade()` stays on the live card to narrow it for `context.source.parentCard`.
            // D-40 moves it onto the view with the use it narrows for (long-term-project-docs/lki-migration-guide.md, "Checks kept on the live card").
            // Final form, roughly: `cardStates.getLastKnownProperties(context.source).isUpgrade()`.
            // LKI migration, temporary: `context.source.parentCard` stays on the live card: it is compared with cards, which a reference never equals, so the card-valued member read on `context.source` elsewhere in the same function stays with it.
            // D-40's flip compares references instead (long-term-project-docs/lki-migration-guide.md, "Card-valued members used as cards").
            // Final form, roughly: `cardStates.getLastKnownProperties(context.source).asUpgrade().asInPlay().parentCard`.
            shouldCardHaveDamageModification: (card, context) => context.source.isUpgrade() && card === context.source.parentCard && cardStates.getLastKnownProperties(context.source.parentCard).title === 'Boba Fett'
        });
    }
}

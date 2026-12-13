// A card-valued member stays on the live card where it is used as a card, because a system takes a card, not a
// reference (F7). So does every card-valued member read on the same receiver in the same function, even one whose
// value is only read in turn (CardValuedReadThrough), and a read through it goes to the getter like any other read.
// A chain through a card is not hoisted into a local, because a zone-gated getter in it could throw where today's
// code never evaluated it.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { IUpgradeAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import { UpgradeCard } from '../../core/card/UpgradeCard';
import type { ICardStateGetter } from '../../core/lki/CardStateGetter';

export default class CardValuedLive extends UpgradeCard {
    protected override getImplementationId() {
        return { id: 'fixture-card-valued-live', internalName: 'fixture-card-valued-live' };
    }

    public override setupCardAbilities(registrar: IUpgradeAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addActionAbility({
            title: 'Give a Shield token to the attached unit, if it is named Luke Skywalker',
            immediateEffect: AbilityHelper.immediateEffects.conditional((context) => ({
                condition: cardStates.getCurrentProperties(context.source).isAttached() && cardStates.getLastKnownProperties(context.source.parentCard).title === 'Luke Skywalker',
                // LKI migration, temporary: `context.source.parentCard` stays on the live card: it is handed to a system, which takes a card, so the card-valued member read on `context.source` elsewhere in the same function stays with it.
                // D-40 lets systems take a reference and moves it onto the view (long-term-project-docs/lki-migration-guide.md, "Card-valued members used as cards").
                // Final form, roughly: `cardStates.getLastKnownProperties(context.source).asUpgrade().asInPlay().parentCard`.
                onTrue: AbilityHelper.immediateEffects.giveShield({ target: context.source.parentCard })
            }))
        });
    }
}

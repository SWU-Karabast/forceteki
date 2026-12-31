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
                onCardLeavesPlay: (event, context) => context.source.inPlayId !== event.card.inPlayId && event.card === context.source.parentCard &&
                  context.source.parentCard?.hasSomeTrait(Trait.Mandalorian) && event.lastKnownInformation.type === CardType.BasicUnit &&
                  context.source.getTriggeredAbilities().length > 0
            },
            immediateEffect: AbilityHelper.immediateEffects.draw()
        });
    }
}

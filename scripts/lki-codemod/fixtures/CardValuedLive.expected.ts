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
                onTrue: AbilityHelper.immediateEffects.giveShield({ target: context.source.parentCard })
            }))
        });
    }
}

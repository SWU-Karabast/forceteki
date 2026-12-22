// `isInPlay()` guarding the card an upgrade is attached to, read from the last-known view, becomes that view's
// `wasInPlay()`. `isAttached()` stays the current view's, even on a card that can only be an upgrade: "if attached
// unit is …" asks about the card it is attached to now (the ruling on Darth Maul's Lightsaber, 2025-09-29). The
// upgrade's view is a local, so the getter for the card it is attached to does not take another getter's call.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { IUpgradeAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import { UpgradeCard } from '../../core/card/UpgradeCard';
import { WildcardCardType } from '../../core/Constants';
import type { ICardStateGetter } from '../../core/lki/CardStateGetter';

export default class AttachedGuard extends UpgradeCard {
    protected override getImplementationId() {
        return { id: 'fixture-attached-guard', internalName: 'fixture-attached-guard' };
    }

    public override setupCardAbilities(registrar: IUpgradeAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addWhenPlayedAbility({
            title: 'Deal 4 damage to a unit if the attached unit is Darth Vader',
            contextTitle: (context) => {
                const sourceCardLki = cardStates.getLastKnownProperties(context.source);
                return `Deal 4 damage to a unit if ${sourceCardLki.wasInPlay() ? cardStates.getLastKnownProperties(sourceCardLki.asUpgrade().asInPlay().parentCard).title : 'the attached unit'} is Darth Vader`;
            },
            targetResolver: {
                cardTypeFilter: WildcardCardType.Unit,
                immediateEffect: AbilityHelper.immediateEffects.conditional({
                    condition: (context) => {
                        const sourceCardLki = cardStates.getLastKnownProperties(context.source);
                        return cardStates.getCurrentProperties(context.source).isAttached() && cardStates.getLastKnownProperties(sourceCardLki.asUpgrade().asInPlay().parentCard).title === 'Darth Vader';
                    },
                    onTrue: AbilityHelper.immediateEffects.damage({ amount: 4 })
                })
            }
        });
    }
}

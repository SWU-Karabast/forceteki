// An in-play guard on the card an upgrade is attached to, read from the last-known view, becomes that view's
// `wasInPlay()`: `isInPlay()`, and `isAttached()` on a card that can only be an upgrade, which answers as
// `isInPlay()` does for one. The upgrade's view is a local, so the getter for the card it is attached to does not
// take another getter's call.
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
                const lastKnownSource = cardStates.getLastKnownProperties(context.source);
                return `Deal 4 damage to a unit if ${lastKnownSource.wasInPlay() ? cardStates.getLastKnownProperties(lastKnownSource.asUpgrade().asInPlay().parentCard).title : 'the attached unit'} is Darth Vader`;
            },
            targetResolver: {
                cardTypeFilter: WildcardCardType.Unit,
                immediateEffect: AbilityHelper.immediateEffects.conditional({
                    condition: (context) => {
                        const lastKnownSource = cardStates.getLastKnownProperties(context.source);
                        return lastKnownSource.wasInPlay() && cardStates.getLastKnownProperties(lastKnownSource.asUpgrade().asInPlay().parentCard).title === 'Darth Vader';
                    },
                    onTrue: AbilityHelper.immediateEffects.damage({ amount: 4 })
                })
            }
        });
    }
}

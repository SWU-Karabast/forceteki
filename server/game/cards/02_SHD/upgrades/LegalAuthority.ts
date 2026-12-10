import type { IAbilityHelper } from '../../../AbilityHelper';
import type { IUpgradeAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { UpgradeCard } from '../../../core/card/UpgradeCard';
import { RelativePlayer } from '../../../core/Constants';
import type { ICardStateGetter } from '../../../core/lki/CardStateGetter';

export default class LegalAuthority extends UpgradeCard {
    protected override getImplementationId() {
        return {
            id: '8877249477',
            internalName: 'legal-authority',
        };
    }

    public override setupCardAbilities(registrar: IUpgradeAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.setAttachCondition((context) => cardStates.getLastKnownProperties(context.attachTarget).controller === context.controllingPlayer);

        registrar.addWhenPlayedAbility({
            title: 'Attached unit captures an enemy non-leader unit with less power than it',
            targetResolver: {
                controller: RelativePlayer.Opponent,
                cardCondition: (card, context) => {
                    const lastKnownSource = cardStates.getLastKnownProperties(context.source);
                    return card.isUnit() && card.getPower() < cardStates.getLastKnownProperties(lastKnownSource.asUpgrade().asInPlay().parentUnit).asUnit()
                        .asInPlay().power;
                },
                immediateEffect: AbilityHelper.immediateEffects.capture((context) => ({
                    captor: context.source.parentUnit
                }))
            }
        });
    }
}

import type { IAbilityHelper } from '../../../AbilityHelper';
import type { IUpgradeAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { UpgradeCard } from '../../../core/card/UpgradeCard';
import { RelativePlayer, Trait } from '../../../core/Constants';
import type { ICardStateGetter } from '../../../core/lki/CardStateGetter';

export default class TheMandaloriansRifle extends UpgradeCard {
    protected override getImplementationId() {
        return {
            id: '0754286363',
            internalName: 'the-mandalorians-rifle',
        };
    }

    public override setupCardAbilities(registrar: IUpgradeAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.setAttachCondition((context) => {
            const lastKnownAttachTarget = cardStates.getLastKnownProperties(context.attachTarget);
            return !lastKnownAttachTarget.hasSomeTrait(Trait.Vehicle) &&
              lastKnownAttachTarget.controller === context.controllingPlayer;
        }
        );

        registrar.addWhenPlayedAbility({
            title: 'If attached unit is The Mandalorian, he captures an exhausted enemy non-leader unit',
            targetResolver: {
                controller: RelativePlayer.Opponent,
                cardCondition: (card) => card.isUnit() && card.exhausted,
                immediateEffect: AbilityHelper.immediateEffects.conditional({
                    condition: (context) => {
                        const lastKnownSource = cardStates.getLastKnownProperties(context.source);
                        return lastKnownSource.wasInPlay() && cardStates.getLastKnownProperties(lastKnownSource.asUpgrade().asInPlay().parentCard).title === 'The Mandalorian';
                    },
                    onTrue: AbilityHelper.immediateEffects.capture((context) => ({
                        captor: context.source.parentUnit
                    }))
                })
            }
        });
    }
}

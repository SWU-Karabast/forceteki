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
        registrar.setAttachCondition((context) =>
            !context.attachTarget.hasSomeTrait(Trait.Vehicle) &&
            context.attachTarget.controller === context.controllingPlayer
        );

        registrar.addWhenPlayedAbility({
            title: 'If attached unit is The Mandalorian, he captures an exhausted enemy non-leader unit',
            targetResolver: {
                controller: RelativePlayer.Opponent,
                cardCondition: (card) => card.isUnit() && card.exhausted,
                immediateEffect: AbilityHelper.immediateEffects.conditional({
                    condition: (context) => {
                        const sourceCardLki = cardStates.getLastKnownProperties(context.source);
                        return cardStates.getCurrentProperties(context.source).isAttached() && cardStates.getLastKnownProperties(sourceCardLki.asUpgrade().asInPlay().parentCard).title === 'The Mandalorian';
                    },
                    onTrue: AbilityHelper.immediateEffects.capture((context) => ({
                        // LKI migration, temporary: `context.source.parentUnit` stays on the live card: it is handed to a system, which takes a card.
                        // D-40 lets systems take a reference and moves it onto the view (long-term-project-docs/lki-migration-guide.md, "Card-valued members used as cards").
                        // Final form, roughly: `cardStates.getLastKnownProperties(context.source).asUpgrade().asInPlay().parentUnit`.
                        captor: context.source.parentUnit
                    }))
                })
            }
        });
    }
}

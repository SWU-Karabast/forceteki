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
        registrar.setAttachCondition((context) => context.attachTarget.controller === context.controllingPlayer);

        registrar.addWhenPlayedAbility({
            title: 'Attached unit captures an enemy non-leader unit with less power than it',
            targetResolver: {
                controller: RelativePlayer.Opponent,
                cardCondition: (card, context) => {
                    const sourceCardLki = cardStates.getLastKnownProperties(context.source);
                    return card.isUnit() && card.getPower() < cardStates.getLastKnownProperties(sourceCardLki.asUpgrade().asInPlay().parentUnit).asUnit().asInPlay().power;
                },
                immediateEffect: AbilityHelper.immediateEffects.capture((context) => ({
                    // LKI migration, temporary: `context.source.parentUnit` stays on the live card: it is handed to a system, which takes a card.
                    // D-40 lets systems take a reference and moves it onto the view (long-term-project-docs/lki-migration-guide.md, "Card-valued members used as cards").
                    // Final form, roughly: `cardStates.getLastKnownProperties(context.source).asUpgrade().asInPlay().parentUnit`.
                    captor: context.source.parentUnit
                }))
            }
        });
    }
}

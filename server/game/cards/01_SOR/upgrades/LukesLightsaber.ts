import type { IAbilityHelper } from '../../../AbilityHelper';
import type { IUpgradeAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { UpgradeCard } from '../../../core/card/UpgradeCard';
import { Trait } from '../../../core/Constants';
import type { ICardStateGetter } from '../../../core/lki/CardStateGetter';

export default class LukesLightsaber extends UpgradeCard {
    protected override getImplementationId() {
        return {
            id: '6903722220',
            internalName: 'lukes-lightsaber',
        };
    }

    public override setupCardAbilities(registrar: IUpgradeAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.setAttachCondition((context) => !context.attachTarget.hasSomeTrait(Trait.Vehicle));

        registrar.addWhenPlayedAbility({
            title: 'Heal all damage from Luke and give him a shield token',
            immediateEffect: AbilityHelper.immediateEffects.conditional((context) => {
                const sourceCardCurrent = cardStates.getCurrentProperties(context.source);
                return {
                    // LKI migration, temporary: `context.source.parentCard` stays on the live card: it is handed to a system, which takes a card, so the card-valued members read on `context.source` elsewhere in the same function stay with it.
                    // D-40 lets systems take a reference and moves it onto the view (long-term-project-docs/lki-migration-guide.md, "Card-valued members used as cards").
                    // Final form, roughly: `cardStates.getLastKnownProperties(context.source).asUpgrade().asInPlay().parentCard`.
                    target: sourceCardCurrent.isAttached() ? context.source.parentCard : null,
                    condition: sourceCardCurrent.isAttached() && cardStates.getLastKnownProperties(context.source.parentCard).title === 'Luke Skywalker',
                    onTrue: AbilityHelper.immediateEffects.simultaneous([
                        AbilityHelper.immediateEffects.heal({ amount: sourceCardCurrent.isAttached() ? cardStates.getLastKnownProperties(context.source.parentUnit).asUnit().asInPlay().damage : 0 }),
                        AbilityHelper.immediateEffects.giveShield()]),
                };
            })
        });
    }
}

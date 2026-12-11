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
        registrar.setAttachCondition((context) => !cardStates.getLastKnownProperties(context.attachTarget).hasSomeTrait(Trait.Vehicle));

        registrar.addWhenPlayedAbility({
            title: 'Heal all damage from Luke and give him a shield token',
            immediateEffect: AbilityHelper.immediateEffects.conditional((context) => {
                const sourceCardCurrent = cardStates.getCurrentProperties(context.source);
                return {
                    target: sourceCardCurrent.isAttached() ? context.source.parentCard : null,
                    condition: sourceCardCurrent.isAttached() && cardStates.getLastKnownProperties(context.source.parentCard).title === 'Luke Skywalker',
                    onTrue: AbilityHelper.immediateEffects.simultaneous([
                        AbilityHelper.immediateEffects.heal({ amount: sourceCardCurrent.isAttached() ? cardStates.getLastKnownProperties(context.source.parentUnit).asUnit()
                            .asInPlay().damage : 0 }),
                        AbilityHelper.immediateEffects.giveShield()]),
                };
            })
        });
    }
}

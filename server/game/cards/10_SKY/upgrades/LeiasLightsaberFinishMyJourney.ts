import type { IAbilityHelper } from '../../../AbilityHelper';
import type { IUpgradeAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { UpgradeCard } from '../../../core/card/UpgradeCard';
import { Trait } from '../../../core/Constants';

export default class LeiasLightsaberFinishMyJourney extends UpgradeCard {
    protected override getImplementationId() {
        return {
            id: 'leias-lightsaber#finish-my-journey-id',
            internalName: 'leias-lightsaber#finish-my-journey',
        };
    }

    public override setupCardAbilities(registrar: IUpgradeAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.setAttachCondition((context) => !context.attachTarget.hasSomeTrait(Trait.Vehicle));

        registrar.addWhenPlayedAbility({
            title: 'If attached unit is Rey or Leia Organa, attack with her. She deals combat damage before the defending unit',
            optional: true,
            immediateEffect: AbilityHelper.immediateEffects.conditional({
                condition: (context) => context.source.isAttached() &&
                  (context.source.parentCard.title === 'Rey' || context.source.parentCard.title === 'Leia Organa'),
                onTrue: AbilityHelper.immediateEffects.attack((attackCtx) => ({
                    target: attackCtx.source.parentCard,
                    targetCondition: (target) => target.isUnit(),
                    optional: false,
                    attackerLastingEffects: {
                        effect: AbilityHelper.ongoingEffects.dealsCombatDamageFirst()
                    }
                }))
            })
        });
    }
}

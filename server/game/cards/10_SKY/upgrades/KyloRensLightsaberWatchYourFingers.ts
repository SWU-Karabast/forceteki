import type { IAbilityHelper } from '../../../AbilityHelper';
import type { IUpgradeAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { UpgradeCard } from '../../../core/card/UpgradeCard';
import { Trait } from '../../../core/Constants';

export default class KyloRensLightsaberWatchYourFingers extends UpgradeCard {
    protected override getImplementationId() {
        return {
            id: 'kylo-rens-lightsaber#watch-your-fingers-id',
            internalName: 'kylo-rens-lightsaber#watch-your-fingers',
        };
    }

    public override setupCardAbilities(registrar: IUpgradeAbilityRegistrar, abilityHelper: IAbilityHelper) {
        registrar.setAttachCondition((context) => !context.attachTarget.hasSomeTrait(Trait.Vehicle));

        registrar.addGainTriggeredAbilityTargetingAttached({
            title: 'While defending, you may have this unit deal combat damage equal to its remaining HP instead of its power',
            when: {
                onAttackDeclared: (event, context) => event.attack.targetIsUnit((target) => target === context.source)
            },
            optional: true,
            immediateEffect: abilityHelper.immediateEffects.forThisAttackCardEffect((context) => ({
                target: context.source,
                effect: abilityHelper.ongoingEffects.dealsCombatDamageEqualToRemainingHp()
            }))
        });
    }
}

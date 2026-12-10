import type { IAbilityHelper } from '../../../AbilityHelper';
import type { IUpgradeAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { UpgradeCard } from '../../../core/card/UpgradeCard';
import { Trait } from '../../../core/Constants';
import { TextHelper } from '../../../core/utils/TextHelper';
import type { ICardStateGetter } from '../../../core/lki/CardStateGetter';

export default class TheDarksaber extends UpgradeCard {
    protected override getImplementationId() {
        return {
            id: '3141660491',
            internalName: 'the-darksaber',
        };
    }

    public override setupCardAbilities(registrar: IUpgradeAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.setAttachCondition((context) => !cardStates.getLastKnownProperties(context.attachTarget).hasSomeTrait(Trait.Vehicle));

        registrar.addGainOnAttackAbilityTargetingAttached({
            title: `Give an Experience token to each other friendly ${TextHelper.Trait.Mandalorian} unit`,
            immediateEffect: AbilityHelper.immediateEffects.giveExperience((context) => {
                const mandalorians = context.player.getArenaUnits().filter((unit) => unit.hasSomeTrait(Trait.Mandalorian) && unit !== context.source);
                return { target: mandalorians };
            })
        });

        registrar.addIgnoreAllAspectPenaltiesAbility({
            title: `Ignore aspect penalties while playing this on a ${TextHelper.Trait.Mandalorian}`,
            attachTargetCondition: (attachTarget) => attachTarget.hasSomeTrait(Trait.Mandalorian)
        });
    }
}

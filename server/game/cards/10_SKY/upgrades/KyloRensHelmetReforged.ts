import type { IAbilityHelper } from '../../../AbilityHelper';
import type { IUpgradeAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { UpgradeCard } from '../../../core/card/UpgradeCard';
import { Trait, WildcardCardType, ZoneName } from '../../../core/Constants';

export default class KyloRensHelmetReforged extends UpgradeCard {
    protected override getImplementationId() {
        return {
            id: 'kylo-rens-helmet#reforged-id',
            internalName: 'kylo-rens-helmet#reforged',
        };
    }

    public override setupCardAbilities(registrar: IUpgradeAbilityRegistrar, abilityHelper: IAbilityHelper) {
        registrar.setAttachCondition((context) => !context.attachTarget.hasSomeTrait(Trait.Vehicle));

        registrar.addActionAbility({
            title: 'Play this upgrade from your discard pile on a unit named Kylo Ren',
            immediateEffect: abilityHelper.immediateEffects.playCardFromOutOfPlay({
                playAsType: WildcardCardType.Upgrade,
                attachTargetCondition: (attachTarget) => attachTarget.title === 'Kylo Ren'
            }),
            zoneFilter: ZoneName.Discard
        });
    }
}

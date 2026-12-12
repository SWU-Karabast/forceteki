import type { IAbilityHelper } from '../../../AbilityHelper';
import type { IUpgradeAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { UpgradeCard } from '../../../core/card/UpgradeCard';
import { AbilityRestriction } from '../../../core/Constants';

export default class FrozenInCarbonite extends UpgradeCard {
    protected override getImplementationId() {
        return {
            id: '7718080954',
            internalName: 'frozen-in-carbonite',
        };
    }

    public override setupCardAbilities(registrar: IUpgradeAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.setAttachCondition((context) => context.attachTarget.isNonLeaderUnit());

        registrar.addWhenPlayedAbility({
            title: 'Exhaust attached unit',
            immediateEffect: AbilityHelper.immediateEffects.exhaust((context) => ({
                // LKI migration, temporary: `context.source.parentCard` stays on the live card: it is handed to a system, which takes a card.
                // Phase 2 lets systems take a reference (long-term-project-docs/lki-migration-guide.md, "Card-valued members used as cards").
                target: context.source.parentCard
            }))
        });

        registrar.addConstantAbilityTargetingAttached({
            title: 'Attached unit can\'t ready',
            ongoingEffect: AbilityHelper.ongoingEffects.cardCannot(AbilityRestriction.Ready)
        });
    }
}

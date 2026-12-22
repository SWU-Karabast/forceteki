import type { IAbilityHelper } from '../../../AbilityHelper';
import type { IUpgradeAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { UpgradeCard } from '../../../core/card/UpgradeCard';
import { Trait, ZoneName } from '../../../core/Constants';

export default class FallenLightsaber extends UpgradeCard {
    protected override getImplementationId() {
        return {
            id: '0160548661',
            internalName: 'fallen-lightsaber',
        };
    }

    public override setupCardAbilities(registrar: IUpgradeAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.setAttachCondition((context) => !context.attachTarget.hasSomeTrait(Trait.Vehicle));

        registrar.addGainOnAttackAbilityTargetingAttached({
            title: 'Deal 1 damage to each ground unit the defending player controls',
            immediateEffect: AbilityHelper.immediateEffects.damage((context) =>
                ({ target: context.player.opponent.getArenaUnits({ arena: ZoneName.GroundArena }), amount: 1 })
            ),
            // LKI migration, temporary: `context.source.parentCard?.hasSomeTrait()` stays on the live card: the rewrite cannot keep its optional chaining.
            // D-40 moves it onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
            // Final form, roughly: `cardStates.getCurrentProperties(context.source).isAttached() && cardStates.getLastKnownProperties(cardStates.getLastKnownProperties(context.source).asUpgrade().asInPlay().parentCard).hasSomeTrait(Trait.Force)`.
            gainCondition: (context) => context.source.parentCard?.hasSomeTrait(Trait.Force)
        });
    }
}

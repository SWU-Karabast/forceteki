import type { IUpgradeAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { UpgradeCard } from '../../../core/card/UpgradeCard';
import { RelativePlayer, Trait } from '../../../core/Constants';
import type { IAbilityHelper } from '../../../AbilityHelper';

export default class Electrostaff extends UpgradeCard {
    protected override getImplementationId() {
        return {
            id: '1323728003',
            internalName: 'electrostaff',
        };
    }

    public override setupCardAbilities(registrar: IUpgradeAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.setAttachCondition((context) => !context.attachTarget.hasSomeTrait(Trait.Vehicle));

        registrar.addConstantAbility({
            title: 'While attached unit is defending, the attacker gets -1/-0',
            targetController: RelativePlayer.Opponent,
            // LKI migration, temporary: `context.source.parentUnit` stays on the live card: it is compared with cards, which a reference never equals.
            // D-40's flip compares references instead (long-term-project-docs/lki-migration-guide.md, "Card-valued members used as cards").
            // Final form, roughly: `cardStates.getLastKnownProperties(context.source).asUpgrade().asInPlay().parentUnit`.
            matchTarget: (card, context) => card.isUnit() && card.isInPlay() && card.isAttacking() && card.activeAttack.getAllTargets().includes(context.source.parentUnit),
            ongoingEffect: AbilityHelper.ongoingEffects.modifyStats({ power: -1, hp: 0 })
        });
    }
}

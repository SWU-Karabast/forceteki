// A read the codemod leaves on the live card, other than a kept guard, gets a note saying why it stays, quoting it as
// the code below has it: here, optional chaining inside its receiver, which the rewrite cannot keep.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../core/card/NonLeaderUnitCard';
import { KeywordName, WildcardZoneName } from '../../core/Constants';

export default class LeftReadNote extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return { id: 'fixture-left-read-note', internalName: 'fixture-left-read-note' };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addConstantAbility({
            title: 'Each friendly unit gains Overwhelm while attacking an enemy unit',
            targetZoneFilter: WildcardZoneName.AnyArena,
            // LKI migration, temporary: `card.activeAttack?.getSingleTarget().isUnit()` stays on the live card: the rewrite cannot keep its optional chaining.
            // D-40 moves it onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
            matchTarget: (card, context) => card.isUnit() && card.controller === context.player && card.activeAttack?.getSingleTarget().isUnit(),
            ongoingEffect: AbilityHelper.ongoingEffects.gainKeyword(KeywordName.Overwhelm)
        });
    }
}

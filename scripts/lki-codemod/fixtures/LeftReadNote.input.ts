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
            matchTarget: (card, context) => card.isUnit() && card.controller === context.player && card.activeAttack?.getSingleTarget().isUnit(),
            ongoingEffect: AbilityHelper.ongoingEffects.gainKeyword(KeywordName.Overwhelm)
        });
    }
}

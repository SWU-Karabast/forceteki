// An untyped `context` makes a zone filter's candidate untyped too, and it is a candidate all the same, read on the
// current view. The untyped argument gets the reference's overload, so the view is narrowed to the same copy, and a
// guard in a predicate takes the `&&` form. A compile error leaves only the reads it comes from: the zone name that
// flows into `arena` stays on the card, and the candidate beside it is rewritten.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../core/card/NonLeaderUnitCard';
import { Trait, WildcardCardType } from '../../core/Constants';

export default class UntypedZoneFilter extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return { id: 'fixture-untyped-zone-filter', internalName: 'fixture-untyped-zone-filter' };
    }

    private countExhaustedUnits(context): number {
        return context.player.getArenaUnits({ condition: (unit) => unit.exhausted }).length;
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addWhenPlayedAbility({
            title: 'Deal damage to a unit equal to the number of exhausted units you control and Vehicle units in its arena',
            targetResolver: {
                cardTypeFilter: WildcardCardType.Unit,
                immediateEffect: AbilityHelper.immediateEffects.damage((context) => {
                    const arenaName = context.target.zoneName;
                    return {
                        amount: this.countExhaustedUnits(context) +
                          context.player.getArenaUnits({ arena: arenaName, condition: (unit) => unit.hasSomeTrait(Trait.Vehicle) }).length
                    };
                })
            }
        });
    }
}

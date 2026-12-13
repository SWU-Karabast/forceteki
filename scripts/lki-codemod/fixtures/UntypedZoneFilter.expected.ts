// An untyped `context` makes a zone filter's candidate untyped too, and it is a candidate all the same: it is read
// directly, so the codemod leaves it as it is and does not report it with the untyped reads. A read whose rewrite does
// not compile stays on the card with a note: the zone name, which the view types where today's `any` does not, no
// longer fits `arena`.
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
                    // LKI migration, temporary: `context.target.zoneName` stays on the live card: the rewrite does not compile here.
                    // D-40 moves it onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
                    // Final form, roughly: `cardStates.getCurrentProperties(context.target).zoneName`.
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

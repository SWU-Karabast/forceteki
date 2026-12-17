import type { IAbilityHelper } from '../../../AbilityHelper';
import { EventCard } from '../../../core/card/EventCard';
import type { IEventAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { TargetMode, WildcardCardType } from '../../../core/Constants';

export default class PowerFailure extends EventCard {
    protected override getImplementationId() {
        return {
            id: '4323691274',
            internalName: 'power-failure',
        };
    }

    public override setupCardAbilities(registrar: IEventAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.setEventAbility({
            title: 'Defeat any number of upgrades on a unit',
            targetResolvers: {
                selectedUnit: {
                    cardTypeFilter: WildcardCardType.Unit,
                    cardCondition: (card) => card.isUnit() && card.upgrades.length > 0,
                    optional: true,
                },
                unitUpgrades: {
                    dependsOn: 'selectedUnit',
                    canChooseNoCards: true,
                    cardTypeFilter: WildcardCardType.Upgrade,
                    mode: TargetMode.Unlimited,
                    // LKI migration, temporary: `context.targets.selectedUnit.upgrades` stays on the live card: its cards are compared with a card, which a reference never equals.
                    // D-40's flip compares references instead (long-term-project-docs/lki-migration-guide.md, "Card-valued members used as cards").
                    // Final form, roughly: `cardStates.getLastKnownProperties(context.targets.selectedUnit).asUnit().asInPlay().upgrades`.
                    cardCondition: (card, context) => context.targets.selectedUnit.upgrades?.includes(card) ?? false,
                    immediateEffect: AbilityHelper.immediateEffects.defeat(),
                }
            }
        });
    }
}

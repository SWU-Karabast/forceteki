// hand fix, input line 37: the candidate was annotated `IUnitCard`; its view now comes from the selector's filters, so check what the callback reads
// against views, line 29: Property 'isUpgraded' does not exist on type 'ICurrentUnitProperties'. Did you mean 'isUpgrade'?
// The switch names a selector's candidate for its view, drops its annotation and its casts, and reads the renamed
// accessors as the view's members, and a card's `name` as the view's `title`. The view comes from the selector's
// filters, so an annotation other than `Card` is listed for a hand fix. A candidate named for its view already keeps
// its name.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../core/card/NonLeaderUnitCard';
import { KeywordName, RelativePlayer, WildcardCardType, WildcardZoneName } from '../../core/Constants';

export default class SwitchSelectorCandidate extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return { id: 'fixture-switch-selector-candidate', internalName: 'fixture-switch-selector-candidate' };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addConstantAbility({
            title: 'Friendly units with 4 or more printed power get +1/+0',
            targetController: RelativePlayer.Self,
            matchTarget: (cardCurrent) => cardCurrent.isUnit() && cardCurrent.printedPower >= 4,
            ongoingEffect: AbilityHelper.ongoingEffects.modifyStats({ power: 1, hp: 0 })
        });

        // Active in any zone with no target zone written, so its target can be out of play, as Ewok Archers' can.
        registrar.addConstantAbility({
            title: 'While this unit is upgraded, it gains Ambush',
            sourceZoneFilter: WildcardZoneName.Any,
            matchTarget: (cardCurrent, context) => cardCurrent.is(context.source) && cardCurrent.isUnit() && cardCurrent.isUpgraded(),
            ongoingEffect: AbilityHelper.ongoingEffects.gainKeyword(KeywordName.Ambush)
        });

        registrar.addWhenPlayedAbility({
            title: 'Defeat a unit with 3 or less power',
            targetResolver: {
                cardTypeFilter: WildcardCardType.Unit,
                cardCondition: (cardCurrent) => cardCurrent.power <= 3,
                immediateEffect: AbilityHelper.immediateEffects.defeat()
            }
        });

        registrar.addOnAttackAbility({
            title: 'Give a Shield token to a friendly unit',
            targetResolver: {
                cardTypeFilter: WildcardCardType.Unit,
                cardCondition: (unitCurrent, context) => unitCurrent.isOneOf(context.player.getArenaUnits()),
                immediateEffect: AbilityHelper.immediateEffects.giveShield()
            }
        });

        registrar.addWhenDefeatedAbility({
            title: 'Exhaust a unit with more HP than power',
            targetResolver: {
                cardTypeFilter: WildcardCardType.Unit,
                cardCondition: (unitCurrent) => unitCurrent.isUnit() && unitCurrent.hp > unitCurrent.power,
                immediateEffect: AbilityHelper.immediateEffects.exhaust()
            }
        });

        registrar.addActionAbility({
            title: 'Exhaust a unit not named Wampa',
            targetResolver: {
                cardTypeFilter: WildcardCardType.Unit,
                cardCondition: (cardCurrent) => cardCurrent.title !== 'Wampa',
                immediateEffect: AbilityHelper.immediateEffects.exhaust()
            }
        });
    }
}

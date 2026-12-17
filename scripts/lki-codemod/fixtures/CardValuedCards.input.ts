// The card-valued members whose values are cards, not a card (`upgrades`, `capturedUnits`), noted as CardValuedUses
// notes `parentCard`: handed to a system, whole, some of them, spread into an array or joined with `concat(…)` (the
// member it is called on and the member it is given alike), or one of them, picked out with `find(…)` or `[0]`, which
// the system takes as a card; their cards searched for a card, which a reference never equals; or kept in a local. On
// an untyped receiver from the fixed set (`context.target`) as on a typed one. A read-through of a member whose group
// stays live (`some(…)`, `filter(…).length`) stays as it is on a rerun, though the first run reads the elements of its
// callback through the getter: on another property or statement than the live use as well as on the same one. A
// member read off one of them picked out with `[0]` or `find(…)` goes through the getter, which is given the picked
// card, so the member stays live with no note of its own, as a rerun finds it.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../core/card/NonLeaderUnitCard';
import { WildcardCardType, ZoneName } from '../../core/Constants';
import { DefeatSourceType } from '../../IDamageOrDefeatSource';

export default class CardValuedCards extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return { id: 'fixture-card-valued-cards', internalName: 'fixture-card-valued-cards' };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addWhenPlayedAbility({
            title: 'Defeat each Shield token on this unit',
            immediateEffect: AbilityHelper.immediateEffects.defeat((context) => ({
                target: context.source.upgrades.filter((upgrade) => upgrade.isShield())
            }))
        });

        registrar.addWhenPlayedAbility({
            title: 'Return each upgrade on this unit and each unit it captured to its owner\'s hand',
            immediateEffect: AbilityHelper.immediateEffects.returnToHand((context) => ({
                target: [...context.source.upgrades, ...context.source.capturedUnits]
            }))
        });

        registrar.addActionAbility({
            title: 'Defeat each upgrade on this unit and each unit it captured',
            cost: AbilityHelper.costs.exhaustSelf(),
            immediateEffect: AbilityHelper.immediateEffects.defeat((context) => ({
                target: context.source.upgrades.concat(context.source.capturedUnits)
            }))
        });

        registrar.addActionAbility({
            title: 'Return each upgrade on a unit to its owner\'s hand',
            cost: AbilityHelper.costs.exhaustSelf(),
            targetResolver: {
                cardTypeFilter: WildcardCardType.Unit,
                immediateEffect: AbilityHelper.immediateEffects.returnToHand((context) => ({
                    target: context.target.upgrades
                }))
            }
        });

        registrar.addReplacementEffectAbility({
            title: 'Upgrades on this unit cannot be returned to hand by enemy card abilities',
            when: {
                onCardMoved: (event, context) =>
                    context.source.upgrades.includes(event.card) &&
                    event.destination === ZoneName.Hand &&
                    event.context.player !== context.player
            }
        });

        registrar.addReplacementEffectAbility({
            title: 'Upgrades on this unit cannot be defeated by enemy card abilities',
            when: {
                onCardDefeated: (event, context) =>
                    context.source.upgrades.some((upgrade) => upgrade.isShield()) &&
                    context.source.upgrades.includes(event.card) &&
                    event.defeatSource.type === DefeatSourceType.Ability &&
                    event.defeatSource.player !== context.player
            }
        });

        registrar.addOnAttackAbility({
            title: 'Deal 1 damage to the defender for each upgrade on this unit',
            immediateEffect: AbilityHelper.immediateEffects.damage((context) => {
                const upgrades = context.source.upgrades;
                return { target: context.event.attack.getSingleTarget(), amount: upgrades.length };
            })
        });

        registrar.addWhenPlayedAbility({
            title: 'Defeat a Shield token on this unit, if it has one',
            immediateEffect: AbilityHelper.immediateEffects.conditional((context) => ({
                condition: context.source.upgrades.some((upgrade) => upgrade.isShield()),
                onTrue: AbilityHelper.immediateEffects.defeat({ target: context.source.upgrades.find((upgrade) => upgrade.isShield()) })
            }))
        });

        registrar.addActionAbility({
            title: 'Return the first upgrade on this unit to its owner\'s hand',
            cost: AbilityHelper.costs.exhaustSelf(),
            immediateEffect: AbilityHelper.immediateEffects.returnToHand((context) => ({
                target: context.source.upgrades[0]
            }))
        });

        registrar.addTriggeredAbility({
            title: 'Draw a card when the only friendly upgrade on this unit, or a unit it captured, leaves play',
            when: {
                onCardLeavesPlay: (event, context) => {
                    const friendly = context.source.upgrades.filter((upgrade) => upgrade.controller === context.player).length;
                    return friendly === 1 && (context.source.upgrades.includes(event.card) || context.source.capturedUnits.includes(event.card));
                }
            },
            immediateEffect: AbilityHelper.immediateEffects.draw()
        });

        registrar.addActionAbility({
            title: 'Draw a card if the first upgrade on this unit is unique, and another if you control a Shield token on it',
            cost: AbilityHelper.costs.exhaustSelf(),
            immediateEffect: AbilityHelper.immediateEffects.draw((context) => ({
                amount: (context.source.upgrades[0].unique ? 1 : 0) + (context.source.upgrades.find((upgrade) => upgrade.isShield()).controller === context.player ? 1 : 0)
            }))
        });
    }
}

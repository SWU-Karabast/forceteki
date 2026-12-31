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
import type { ICardStateGetter } from '../../core/lki/CardStateGetter';

export default class CardValuedCards extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return { id: 'fixture-card-valued-cards', internalName: 'fixture-card-valued-cards' };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addWhenPlayedAbility({
            title: 'Defeat each Shield token on this unit',
            immediateEffect: AbilityHelper.immediateEffects.defeat((context) => ({
                // LKI migration, temporary: `context.source.upgrades` stays on the live card: it is handed to a system, which takes cards.
                // D-40 lets systems take a reference and moves it onto the view (long-term-project-docs/lki-migration-guide.md, "Card-valued members used as cards").
                // Final form, roughly: `cardStates.getLastKnownProperties(context.source).asUnit().asInPlay().upgrades`.
                target: context.source.upgrades.filter((upgrade) => cardStates.getLastKnownProperties(upgrade).isShield())
            }))
        });

        registrar.addWhenPlayedAbility({
            title: 'Return each upgrade on this unit and each unit it captured to its owner\'s hand',
            immediateEffect: AbilityHelper.immediateEffects.returnToHand((context) => ({
                // LKI migration, temporary: `context.source.upgrades` and `context.source.capturedUnits` stay on the live card: they are handed to a system, which takes cards.
                // D-40 lets systems take a reference and moves them onto the view (long-term-project-docs/lki-migration-guide.md, "Card-valued members used as cards").
                // Final form, roughly: `cardStates.getLastKnownProperties(context.source).asUnit().asInPlay().upgrades` and `cardStates.getLastKnownProperties(context.source).asUnit().asInPlay().capturedUnits`.
                target: [...context.source.upgrades, ...context.source.capturedUnits]
            }))
        });

        registrar.addActionAbility({
            title: 'Defeat each upgrade on this unit and each unit it captured',
            cost: AbilityHelper.costs.exhaustSelf(),
            immediateEffect: AbilityHelper.immediateEffects.defeat((context) => ({
                // LKI migration, temporary: `context.source.upgrades` and `context.source.capturedUnits` stay on the live card: they are handed to a system, which takes cards.
                // D-40 lets systems take a reference and moves them onto the view (long-term-project-docs/lki-migration-guide.md, "Card-valued members used as cards").
                // Final form, roughly: `cardStates.getLastKnownProperties(context.source).asUnit().asInPlay().upgrades` and `cardStates.getLastKnownProperties(context.source).asUnit().asInPlay().capturedUnits`.
                target: context.source.upgrades.concat(context.source.capturedUnits)
            }))
        });

        registrar.addActionAbility({
            title: 'Return each upgrade on a unit to its owner\'s hand',
            cost: AbilityHelper.costs.exhaustSelf(),
            targetResolver: {
                cardTypeFilter: WildcardCardType.Unit,
                immediateEffect: AbilityHelper.immediateEffects.returnToHand((context) => ({
                    // LKI migration, temporary: `context.target.upgrades` stays on the live card: it is handed to a system, which takes cards.
                    // D-40 lets systems take a reference and moves it onto the view (long-term-project-docs/lki-migration-guide.md, "Card-valued members used as cards").
                    // Final form, roughly: `cardStates.getLastKnownProperties(context.target).asUnit().asInPlay().upgrades`.
                    target: context.target.upgrades
                }))
            }
        });

        registrar.addReplacementEffectAbility({
            title: 'Upgrades on this unit cannot be returned to hand by enemy card abilities',
            when: {
                // LKI migration, temporary: `context.source.upgrades` stays on the live card: its cards are compared with a card, which a reference never equals.
                // D-40's flip compares references instead (long-term-project-docs/lki-migration-guide.md, "Card-valued members used as cards").
                // Final form, roughly: `cardStates.getLastKnownProperties(context.source).asUnit().asInPlay().upgrades`.
                onCardMoved: (event, context) =>
                    context.source.upgrades.includes(event.card) &&
                    event.destination === ZoneName.Hand &&
                    event.context.player !== context.player
            }
        });

        registrar.addReplacementEffectAbility({
            title: 'Upgrades on this unit cannot be defeated by enemy card abilities',
            when: {
                // LKI migration, temporary: `context.source.upgrades` stays on the live card: its cards are compared with a card, which a reference never equals, so the card-valued member read on `context.source` elsewhere in the same function stays with it.
                // D-40's flip compares references instead (long-term-project-docs/lki-migration-guide.md, "Card-valued members used as cards").
                // Final form, roughly: `cardStates.getLastKnownProperties(context.source).asUnit().asInPlay().upgrades`.
                onCardDefeated: (event, context) =>
                    context.source.upgrades.some((upgrade) => cardStates.getLastKnownProperties(upgrade).isShield()) &&
                    context.source.upgrades.includes(event.card) &&
                    event.defeatSource.type === DefeatSourceType.Ability &&
                    event.defeatSource.player !== context.player
            }
        });

        registrar.addOnAttackAbility({
            title: 'Deal 1 damage to the defender for each upgrade on this unit',
            immediateEffect: AbilityHelper.immediateEffects.damage((context) => {
                // LKI migration, temporary: `context.source.upgrades` stays on the live card: it is kept in a local, which the codemod does not follow.
                // D-40 moves it onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Card-valued members used as cards").
                // Final form, roughly: `cardStates.getLastKnownProperties(context.source).asUnit().asInPlay().upgrades`.
                const upgrades = context.source.upgrades;
                return { target: context.event.attack.getSingleTarget(), amount: upgrades.length };
            })
        });

        registrar.addWhenPlayedAbility({
            title: 'Defeat a Shield token on this unit, if it has one',
            immediateEffect: AbilityHelper.immediateEffects.conditional((context) => ({
                condition: context.source.upgrades.some((upgrade) => cardStates.getLastKnownProperties(upgrade).isShield()),
                // LKI migration, temporary: `context.source.upgrades` stays on the live card: it is handed to a system, which takes a card, so the card-valued member read on `context.source` elsewhere in the same function stays with it.
                // D-40 lets systems take a reference and moves it onto the view (long-term-project-docs/lki-migration-guide.md, "Card-valued members used as cards").
                // Final form, roughly: `cardStates.getLastKnownProperties(context.source).asUnit().asInPlay().upgrades`.
                onTrue: AbilityHelper.immediateEffects.defeat({ target: context.source.upgrades.find((upgrade) => cardStates.getLastKnownProperties(upgrade).isShield()) })
            }))
        });

        registrar.addActionAbility({
            title: 'Return the first upgrade on this unit to its owner\'s hand',
            cost: AbilityHelper.costs.exhaustSelf(),
            immediateEffect: AbilityHelper.immediateEffects.returnToHand((context) => ({
                // LKI migration, temporary: `context.source.upgrades` stays on the live card: it is handed to a system, which takes a card.
                // D-40 lets systems take a reference and moves it onto the view (long-term-project-docs/lki-migration-guide.md, "Card-valued members used as cards").
                // Final form, roughly: `cardStates.getLastKnownProperties(context.source).asUnit().asInPlay().upgrades`.
                target: context.source.upgrades[0]
            }))
        });

        registrar.addTriggeredAbility({
            title: 'Draw a card when the only friendly upgrade on this unit, or a unit it captured, leaves play',
            when: {
                onCardLeavesPlay: (event, context) => {
                    const friendly = context.source.upgrades.filter((upgrade) => cardStates.getLastKnownProperties(upgrade).controller === context.player).length;
                    // LKI migration, temporary: `context.source.upgrades` and `context.source.capturedUnits` stay on the live card: their cards are compared with cards, which a reference never equals, so the card-valued member read on `context.source` elsewhere in the same function stays with them.
                    // D-40's flip compares references instead (long-term-project-docs/lki-migration-guide.md, "Card-valued members used as cards").
                    // Final form, roughly: `cardStates.getLastKnownProperties(context.source).asUnit().asInPlay().upgrades` and `cardStates.getLastKnownProperties(context.source).asUnit().asInPlay().capturedUnits`.
                    return friendly === 1 && (context.source.upgrades.includes(event.card) || context.source.capturedUnits.includes(event.card));
                }
            },
            immediateEffect: AbilityHelper.immediateEffects.draw()
        });

        registrar.addActionAbility({
            title: 'Draw a card if the first upgrade on this unit is unique, and another if you control a Shield token on it',
            cost: AbilityHelper.costs.exhaustSelf(),
            immediateEffect: AbilityHelper.immediateEffects.draw((context) => ({
                amount: (cardStates.getLastKnownProperties(context.source.upgrades[0]).unique ? 1 : 0) + (cardStates.getLastKnownProperties(context.source.upgrades.find((upgrade) => cardStates.getLastKnownProperties(upgrade).isShield())).controller === context.player ? 1 : 0)
            }))
        });
    }
}

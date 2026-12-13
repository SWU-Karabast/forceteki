// A read of the legacy last-known information, an event's `lastKnownInformation` or an attack event's
// `attackerLastKnownInformation` or `defendersLastKnownInformation`, stays as it is, with a note: phase 4 reads it
// through the getter. So does a member read off a value of its type that no such member holds, as the exploit cost's
// selected units are (`CostHelpers.getExploitedUnits(…)`). The note quotes the member read off the struct, with the
// source's optional chaining and any cast, or the member that holds it where nothing is read off the struct (the
// array's `filter(…)`), on one line however the code below breaks it, without the comments in it, on lines of their
// own, after code or right after an opening bracket, a note the codemod writes there among them, and with any
// backticks of its own. A card read off it (`exploited.card.cost`) goes through the getter where it is, not in a local
// at the top of the function, which would take the read the note quotes away from the note. So a check on that card
// narrows nothing for a later read of it: after `exploited.card.hasCost()`, `exploited.card.cost` does not compile
// through the getter, and both stay on the live card. `isUnit()` still serves, as the getter's `asUnit()` asserts it.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { AbilityContext } from '../../core/ability/AbilityContext';
import type { INonLeaderUnitAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../core/card/NonLeaderUnitCard';
import { EventName, WildcardCardType, WildcardRelativePlayer, ZoneName } from '../../core/Constants';
import * as CostHelpers from '../../core/cost/CostHelpers';
import type { GameEvent } from '../../core/event/GameEvent';
import type { ILastKnownInformation } from '../../core/event/LastKnownInformation';
import { EnumHelpers } from '../../core/utils/EnumHelpers';
import type { ICardStateGetter } from '../../core/lki/CardStateGetter';

export default class LegacyLastKnown extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return { id: 'fixture-legacy-last-known', internalName: 'fixture-legacy-last-known' };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addTriggeredAbility({
            title: 'Draw a card when an enemy unit leaves play',
            when: {
                // LKI migration, temporary: `event.lastKnownInformation.type` and `event.lastKnownInformation.controller` read the legacy last-known information, which the getter replaces.
                // Phase 4 reads them through the getter instead (long-term-project-docs/lki-migration-guide.md, "The legacy last-known information").
                // Final form, roughly: `cardStates.getLastKnownProperties(event.card).type` and `cardStates.getLastKnownProperties(event.card).controller`.
                onCardLeavesPlay: (event, context) => EnumHelpers.isUnit(event.lastKnownInformation.type) && event.lastKnownInformation.controller !== context.player
            },
            immediateEffect: AbilityHelper.immediateEffects.draw()
        });

        registrar.addTriggeredAbility({
            title: 'Give a Shield token to a friendly unit in the same arena as the attacker',
            when: {
                onAttackDeclared: (event, context) => event.attack.getAllTargets().includes(context.player.base)
            },
            targetResolver: {
                // LKI migration, temporary: `context.event.attackerLastKnownInformation.arena` reads the legacy last-known information, which the getter replaces.
                // Phase 4 reads it through the getter instead (long-term-project-docs/lki-migration-guide.md, "The legacy last-known information").
                // Final form, roughly: `cardStates.getLastKnownProperties(context.event.attack.attacker).arena`.
                cardCondition: (card, context) => card.controller === context.player && card.zoneName === context.event.attackerLastKnownInformation.arena,
                immediateEffect: AbilityHelper.immediateEffects.giveShield()
            }
        });

        registrar.addWhenDefeatedAbility({
            title: 'Return an upgrade that was attached to this unit to its owner\'s hand',
            optional: true,
            targetResolver: {
                zoneFilter: ZoneName.Discard,
                controller: WildcardRelativePlayer.Any,
                // LKI migration, temporary: `context.event?.lastKnownInformation?.upgrades` reads the legacy last-known information, which the getter replaces.
                // Phase 4 reads it through the getter instead (long-term-project-docs/lki-migration-guide.md, "The legacy last-known information").
                // Final form, roughly: `cardStates.getLastKnownProperties(context.event.card).asUnit().asInPlay().upgrades`, after a test that `context.event` is there.
                cardCondition: (card, context) => context.event?.lastKnownInformation?.upgrades.includes(card),
                immediateEffect: AbilityHelper.immediateEffects.returnToHand()
            }
        });

        registrar.addWhenDefeatedAbility({
            title: 'Deal damage to the enemy base equal to this unit\'s power',
            immediateEffect: AbilityHelper.immediateEffects.damage((context) => {
                // LKI migration, temporary: `context.event.lastKnownInformation` reads the legacy last-known information, which the getter replaces.
                // Phase 4 reads it through the getter instead (long-term-project-docs/lki-migration-guide.md, "The legacy last-known information").
                // Final form, roughly: `cardStates.getLastKnownProperties(context.event.card)`.
                const lastKnown = context.event.lastKnownInformation;
                return { target: context.player.opponent.base, amount: lastKnown.power };
            })
        });

        registrar.addActionAbility({
            title: 'Return a non-leader unit to its owner\'s hand. If you do, deal damage equal to its cost to the enemy base',
            cost: AbilityHelper.costs.exhaustSelf(),
            targetResolver: {
                cardTypeFilter: WildcardCardType.NonLeaderUnit,
                immediateEffect: AbilityHelper.immediateEffects.returnToHand()
            },
            ifYouDo: (ifYouDoContext) => ({
                title: 'Deal damage equal to its cost to the enemy base',
                immediateEffect: AbilityHelper.immediateEffects.damage({ target: ifYouDoContext.player.opponent.base, amount: this.returnedUnitCost(ifYouDoContext) })
            })
        });

        registrar.addWhenDefeatedAbility({
            title: 'Deal damage to the enemy base equal to the cost of a defeated upgrade that was on this unit',
            immediateEffect: AbilityHelper.immediateEffects.damage((context) => ({
                target: context.player.opponent.base,
                amount: this.defeatedUpgradeCost(context)
            }))
        });

        registrar.addActionAbility({
            title: 'Return a non-leader unit to its owner\'s hand. If you do, draw a card',
            cost: AbilityHelper.costs.exhaustSelf(),
            targetResolver: {
                cardTypeFilter: WildcardCardType.NonLeaderUnit,
                immediateEffect: AbilityHelper.immediateEffects.returnToHand()
            },
            ifYouDo: (ifYouDoContext) => ({
                title: `Draw a card for returning ${this.movedCardTitle(ifYouDoContext)}`,
                immediateEffect: AbilityHelper.immediateEffects.draw()
            })
        });

        registrar.addWhenPlayedAbility({
            title: 'Deal damage to the enemy base equal to the power of each unit exploited to play this unit',
            immediateEffect: AbilityHelper.immediateEffects.damage((context) => ({
                target: context.player.opponent.base,
                // LKI migration, temporary: `exploited.power` reads the legacy last-known information, which the getter replaces.
                // Phase 4 reads it through the getter instead (long-term-project-docs/lki-migration-guide.md, "The legacy last-known information").
                // Final form: not known yet: no decision says how card code reads what replaces this struct (the exploit cost's units, register §C; a watcher's entry, C9).
                amount: CostHelpers.getExploitedUnits(context.event).reduce((sum, exploited) => sum + exploited.power, 0)
            }))
        });

        registrar.addOnAttackAbility({
            title: 'Give a Shield token to this unit if the defender had more power than it',
            immediateEffect: AbilityHelper.immediateEffects.conditional({
                // LKI migration, temporary: `context.event.defendersLastKnownInformation?.[0]?.power` reads the legacy last-known information, which the getter replaces.
                // Phase 4 reads it through the getter instead (long-term-project-docs/lki-migration-guide.md, "The legacy last-known information").
                // Final form: not known yet: `defendersLastKnownInformation` is to be deleted (register §D), and no decision says what reads a defender as it was.
                condition: (context) => context.event.defendersLastKnownInformation?.[0]?.power > cardStates.getLastKnownProperties(context.source).asUnit().asInPlay().power,
                onTrue: AbilityHelper.immediateEffects.giveShield()
            })
        });

        registrar.addOnAttackAbility({
            title: 'Deal 1 damage to the enemy base for each defender with 4 or more power',
            immediateEffect: AbilityHelper.immediateEffects.damage((context) => ({
                target: context.player.opponent.base,
                // LKI migration, temporary: `context.event.defendersLastKnownInformation` reads the legacy last-known information, which the getter replaces.
                // Phase 4 reads it through the getter instead (long-term-project-docs/lki-migration-guide.md, "The legacy last-known information").
                // Final form: not known yet: `defendersLastKnownInformation` is to be deleted (register §D), and no decision says what reads a defender as it was.
                amount: context.event.defendersLastKnownInformation.filter((defender) => defender.power >= 4).length
            }))
        });

        registrar.addWhenPlayedAbility({
            title: 'Deal damage to the enemy base equal to the cost of each unit exploited to play this unit',
            immediateEffect: AbilityHelper.immediateEffects.sequential((context) => CostHelpers.getExploitedUnits(context.event).map((exploited) =>
                AbilityHelper.immediateEffects.damage({
                    target: context.player.opponent.base,
                    // LKI migration, temporary: `exploited.card` reads the legacy last-known information, which the getter replaces.
                    // Phase 4 reads it through the getter instead (long-term-project-docs/lki-migration-guide.md, "The legacy last-known information").
                    // Final form: not known yet: no decision says how card code reads what replaces this struct (the exploit cost's units, register §C; a watcher's entry, C9).
                    amount: cardStates.getLastKnownProperties(exploited.card).isUnit() ? cardStates.getLastKnownProperties(exploited.card).asUnit().cost : 0
                })
            ))
        });

        registrar.addWhenPlayedAbility({
            title: 'Deal 1 damage to the enemy base for each unit exploited to play this unit that cost 3 or less',
            immediateEffect: AbilityHelper.immediateEffects.sequential((context) => CostHelpers.getExploitedUnits(context.event).map((exploited) =>
                AbilityHelper.immediateEffects.damage({
                    target: context.player.opponent.base,
                    // LKI migration, temporary: `exploited.card.hasCost()` and `exploited.card.cost` stay on the live card: the rewrite does not compile here.
                    // D-40 moves them onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
                    // Final form, roughly: `cardStates.getLastKnownProperties(exploited.card).hasCost()` and `cardStates.getLastKnownProperties(exploited.card).asCosted().cost`.
                    // LKI migration, temporary: `exploited.card` reads the legacy last-known information, which the getter replaces.
                    // Phase 4 reads it through the getter instead (long-term-project-docs/lki-migration-guide.md, "The legacy last-known information").
                    // Final form: not known yet: no decision says how card code reads what replaces this struct (the exploit cost's units, register §C; a watcher's entry, C9).
                    amount: exploited.card.hasCost() && exploited.card.cost <= 3 ? 1 : 0
                })
            ))
        });

        registrar.addWhenDefeatedAbility({
            title: 'Deal damage to the enemy base equal to this unit\'s cost',
            immediateEffect: AbilityHelper.immediateEffects.damage((context) => ({
                target: context.player.opponent.base,
                amount: this.defeatedCost(context.event, cardStates)
            }))
        });
    }

    private defeatedCost(event: GameEvent, cardStates: ICardStateGetter): number {
        // LKI migration, temporary: `event.lastKnownInformation.card` reads the legacy last-known information, which the getter replaces.
        // Phase 4 reads it through the getter instead (long-term-project-docs/lki-migration-guide.md, "The legacy last-known information").
        // Final form, roughly: `event.card`.
        return cardStates.getLastKnownProperties(event.lastKnownInformation.card).isUnit() ? cardStates.getLastKnownProperties(event.lastKnownInformation.card).asUnit().cost : 0;
    }

    private returnedUnitCost(context: AbilityContext): number {
        // LKI migration, temporary: `context.events.find((event) => event.name === EventName.OnCardMoved && event.card === context.target)?.lastKnownInformation?.cost` reads the legacy last-known information, which the getter replaces.
        // Phase 4 reads it through the getter instead (long-term-project-docs/lki-migration-guide.md, "The legacy last-known information").
        // Final form, roughly: `cardStates.getLastKnownProperties(context.events.find(…).card).asCosted().cost`, after a test that `context.events.find(…)` is there.
        return context.events.find(
            (event) => event.name === EventName.OnCardMoved && event.card === context.target
        )?.lastKnownInformation?.cost ?? 0;
    }

    private defeatedUpgradeCost(context: AbilityContext<NonLeaderUnitCard>): number {
        // LKI migration, temporary: `context.events.find((event) => { if (event.name !== EventName.OnCardDefeated) { return false; } return context.source.upgrades.includes(event.card); })?.lastKnownInformation?.cost` reads the legacy last-known information, which the getter replaces.
        // Phase 4 reads it through the getter instead (long-term-project-docs/lki-migration-guide.md, "The legacy last-known information").
        // Final form, roughly: `cardStates.getLastKnownProperties(context.events.find(…).card).asCosted().cost`, after a test that `context.events.find(…)` is there.
        return context.events.find((event) => { // the first `onCardDefeated` of one
            // an upgrade that was on this unit, not `context.target`
            if (event.name !== EventName.OnCardDefeated) { /* `return false` skips it */
                return false;
            }
            // LKI migration, temporary: `context.source.upgrades` stays on the live card: its cards are compared with a card, which a reference never equals.
            // D-40's flip compares references instead (long-term-project-docs/lki-migration-guide.md, "Card-valued members used as cards").
            // Final form, roughly: `cardStates.getLastKnownProperties(context.source).asUnit().asInPlay().upgrades`.
            return context.source.upgrades.includes(event.card);
        })?.lastKnownInformation?.cost ?? 0;
    }

    private movedCardTitle(context: AbilityContext): string {
        // LKI migration, temporary: `(context.events.find((event) => `${event.name}` === `${EventName.OnCardMoved}`)?.lastKnownInformation as ILastKnownInformation)?.title` reads the legacy last-known information, which the getter replaces.
        // Phase 4 reads it through the getter instead (long-term-project-docs/lki-migration-guide.md, "The legacy last-known information").
        // Final form, roughly: `cardStates.getLastKnownProperties(context.events.find(…).card).title`, after a test that `context.events.find(…)` is there.
        return (context.events.find((event) => `${/* its name */ event.name}` === `${EventName.OnCardMoved}`)?.lastKnownInformation as ILastKnownInformation)?.title;
    }
}

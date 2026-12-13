// A card-valued member used as a card stays on the live card (F7), with a note that says how it is used and what
// changes that (D-40): systems that take a reference, after which D-40 moves it onto the view; D-40's flip, which
// compares references; or, for a local, which the codemod does not follow, or any other use (returned), D-40 moving
// it onto the view before its flip. Its value is followed to the system through what hands it on as it is (`??`, a
// branch of `?:`, a cast), from an arrow's body or a factory's `return`. It counts the systems, and a system given
// two cards in an array takes cards. The note of a function's first one says that the card-valued members read on the
// same card elsewhere in it stay live with it, and names that card. A test of its truth is a read, which goes through
// the view, also on either side of `||` whose result is the test, and through a cast or parentheses (a cast to a card
// type does not compile on a reference, and gets the note of a read the rewrite cannot compile). A member whose value
// another read reads needs no note of its own, as the note of that read quotes it (the optional call). One the view
// cannot give where its value is read stays too, with the note of a read the rewrite cannot compile. A note goes
// above an `eslint-disable-next-line` directly above its property, which applies to the line after it.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { AbilityContext } from '../../core/ability/AbilityContext';
import type { IUpgradeAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import type { IUnitCard } from '../../core/card/propertyMixins/UnitProperties';
import { UpgradeCard } from '../../core/card/UpgradeCard';
import { RelativePlayer, Trait, WildcardCardType } from '../../core/Constants';
import type { ICardStateGetter } from '../../core/lki/CardStateGetter';

export default class CardValuedUses extends UpgradeCard {
    protected override getImplementationId() {
        return { id: 'fixture-card-valued-uses', internalName: 'fixture-card-valued-uses' };
    }

    public override setupCardAbilities(registrar: IUpgradeAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addWhenPlayedAbility({
            title: 'Attack with attached unit',
            immediateEffect: AbilityHelper.immediateEffects.attack((context) => ({
                // LKI migration, temporary: `context.source.parentCard` stays on the live card: it is handed to a system, which takes a card.
                // D-40 lets systems take a reference and moves it onto the view (long-term-project-docs/lki-migration-guide.md, "Card-valued members used as cards").
                // Final form, roughly: `cardStates.getLastKnownProperties(context.source).asUpgrade().asInPlay().parentCard`.
                attacker: context.source.parentCard
            }))
        });

        registrar.addWhenPlayedAbility({
            title: 'Exhaust attached unit and give it a Shield token, if it is an undamaged Luke Skywalker',
            immediateEffect: AbilityHelper.immediateEffects.conditional((context) => ({
                condition: cardStates.getLastKnownProperties(context.source.parentCard).title === 'Luke Skywalker' && cardStates.getLastKnownProperties(context.source.parentUnit).asUnit().asInPlay().damage === 0,
                // LKI migration, temporary: `context.source.parentCard` stays on the live card: it is handed to systems, which take a card, so the card-valued members read on `context.source` elsewhere in the same function stay with it.
                // D-40 lets systems take a reference and moves it onto the view (long-term-project-docs/lki-migration-guide.md, "Card-valued members used as cards").
                // Final form, roughly: `cardStates.getLastKnownProperties(context.source).asUpgrade().asInPlay().parentCard`.
                onTrue: AbilityHelper.immediateEffects.simultaneous([AbilityHelper.immediateEffects.exhaust({ target: context.source.parentCard }), AbilityHelper.immediateEffects.giveShield({ target: context.source.parentCard })])
            }))
        });

        registrar.addActionAbility({
            title: 'Exhaust attached unit and the unit another upgrade is attached to',
            targetResolver: {
                cardTypeFilter: WildcardCardType.Upgrade,
                immediateEffect: AbilityHelper.immediateEffects.exhaust((context) => ({
                    // LKI migration, temporary: `context.source.parentCard` and `context.target.parentCard` stay on the live card: they are handed to a system, which takes cards.
                    // D-40 lets systems take a reference and moves them onto the view (long-term-project-docs/lki-migration-guide.md, "Card-valued members used as cards").
                    // Final form, roughly: `cardStates.getLastKnownProperties(context.source).asUpgrade().asInPlay().parentCard` and `cardStates.getLastKnownProperties(context.target).asUpgrade().asInPlay().parentCard`.
                    target: [context.source.parentCard, context.target.parentCard]
                }))
            }
        });

        registrar.addConstantAbility({
            title: 'While attached unit is defending, the attacker gets -1/-0',
            targetController: RelativePlayer.Opponent,
            // LKI migration, temporary: `context.source.parentUnit` stays on the live card: it is compared with cards, which a reference never equals.
            // D-40's flip compares references instead (long-term-project-docs/lki-migration-guide.md, "Card-valued members used as cards").
            // Final form, roughly: `cardStates.getLastKnownProperties(context.source).asUpgrade().asInPlay().parentUnit`.
            matchTarget: (card, context) => card.isUnit() && card.isAttacking() && card.activeAttack.getAllTargets().includes(context.source.parentUnit),
            ongoingEffect: AbilityHelper.ongoingEffects.modifyStats({ power: -1, hp: 0 })
        });

        registrar.addActionAbility({
            title: 'Deal 1 damage to attached unit, or 2 if it is the chosen unit',
            contextTitle: (context) => {
                // LKI migration, temporary: `context.source.parentCard` stays on the live card: it is kept in a local, which the codemod does not follow.
                // D-40 moves it onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Card-valued members used as cards").
                // Final form, roughly: `cardStates.getLastKnownProperties(context.source).asUpgrade().asInPlay().parentCard`.
                const parent = context.source.parentCard;
                return `Deal damage to ${cardStates.getLastKnownProperties(parent).title}`;
            },
            targetResolver: {
                cardTypeFilter: WildcardCardType.Unit,
                // LKI migration, temporary: `context.source.parentCard` stays on the live card: it is handed to a system, which takes a card.
                // D-40 lets systems take a reference and moves it onto the view (long-term-project-docs/lki-migration-guide.md, "Card-valued members used as cards").
                // Final form, roughly: `cardStates.getLastKnownProperties(context.source).asUpgrade().asInPlay().parentCard`.
                // LKI migration, temporary: `context.source.parentCard` stays on the live card: it is compared with cards, which a reference never equals.
                // D-40's flip compares references instead (long-term-project-docs/lki-migration-guide.md, "Card-valued members used as cards").
                // Final form, roughly: `cardStates.getLastKnownProperties(context.source).asUpgrade().asInPlay().parentCard`.
                immediateEffect: AbilityHelper.immediateEffects.damage((context) => ({ target: context.source.parentCard, amount: context.target === context.source.parentCard ? 2 : 1 }))
            }
        });

        registrar.addWhenPlayedAbility({
            title: 'Give a Shield token to attached unit, if it is a Mandalorian',
            immediateEffect: AbilityHelper.immediateEffects.conditional((context) => ({
                // LKI migration, temporary: `context.source.parentCard?.hasSomeTrait()` stays on the live card: the rewrite cannot keep its optional chaining.
                // D-40 moves it onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
                // Final form, roughly: `cardStates.getCurrentProperties(context.source).isAttached() && cardStates.getLastKnownProperties(cardStates.getLastKnownProperties(context.source).asUpgrade().asInPlay().parentCard).hasSomeTrait(Trait.Mandalorian)`.
                condition: context.source.parentCard?.hasSomeTrait(Trait.Mandalorian),
                // LKI migration, temporary: `context.source.parentCard` stays on the live card: it is handed to a system, which takes a card.
                // D-40 lets systems take a reference and moves it onto the view (long-term-project-docs/lki-migration-guide.md, "Card-valued members used as cards").
                // Final form, roughly: `cardStates.getLastKnownProperties(context.source).asUpgrade().asInPlay().parentCard`.
                onTrue: AbilityHelper.immediateEffects.giveShield({ target: context.source.parentCard })
            }))
        });

        registrar.addConstantAbilityTargetingAttached({
            title: 'While attached unit has 4 or more upgrades on it, it gets +1/+1',
            // LKI migration, temporary: `context.source.parentCard.upgrades` stays on the live card: the rewrite does not compile here.
            // D-40 moves it onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
            // Final form, roughly: `cardStates.getLastKnownProperties(cardStates.getLastKnownProperties(context.source).asUpgrade().asInPlay().parentCard).asUnit().asInPlay().upgrades`.
            condition: (context) => context.source.parentCard.upgrades.length >= 4,
            ongoingEffect: AbilityHelper.ongoingEffects.modifyStats({ power: 1, hp: 1 })
        });

        registrar.addActionAbility({
            title: 'Heal 2 damage from attached unit, or from your base if this upgrade is attached to none',
            cost: AbilityHelper.costs.exhaustSelf(),
            immediateEffect: AbilityHelper.immediateEffects.heal((context) => ({
                amount: 2,
                // LKI migration, temporary: `context.source.parentCard` stays on the live card: it is handed to a system, which takes a card.
                // D-40 lets systems take a reference and moves it onto the view (long-term-project-docs/lki-migration-guide.md, "Card-valued members used as cards").
                // Final form, roughly: `cardStates.getLastKnownProperties(context.source).asUpgrade().asInPlay().parentCard`.
                target: context.source.parentCard ?? context.player.base
            }))
        });

        registrar.addWhenPlayedAbility({
            title: 'Give an Experience token to attached unit, if you have the initiative',
            immediateEffect: AbilityHelper.immediateEffects.giveExperience((context) => {
                // LKI migration, temporary: `context.source.parentCard` stays on the live card: it is handed to a system, which takes a card.
                // D-40 lets systems take a reference and moves it onto the view (long-term-project-docs/lki-migration-guide.md, "Card-valued members used as cards").
                // Final form, roughly: `cardStates.getLastKnownProperties(context.source).asUpgrade().asInPlay().parentCard`.
                return { target: context.player.hasInitiative() ? context.source.parentCard : [] };
            })
        });

        registrar.addWhenPlayedAbility({
            title: 'Exhaust attached unit',
            immediateEffect: AbilityHelper.immediateEffects.exhaust((context) => ({
                // LKI migration, temporary: `context.source.parentCard` stays on the live card: it is handed to a system, which takes a card.
                // D-40 lets systems take a reference and moves it onto the view (long-term-project-docs/lki-migration-guide.md, "Card-valued members used as cards").
                // Final form, roughly: `cardStates.getLastKnownProperties(context.source).asUpgrade().asInPlay().parentCard`.
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                target: context.source.parentCard as any
            }))
        });

        registrar.addActionAbility({
            title: 'Draw a card if this upgrade is attached to Luke Skywalker',
            cost: AbilityHelper.costs.exhaustSelf(),
            immediateEffect: AbilityHelper.immediateEffects.conditional({
                condition: (context) => {
                    const sourceCardLki = cardStates.getLastKnownProperties(context.source);
                    return sourceCardLki.asUpgrade().asInPlay().parentCard ? cardStates.getLastKnownProperties(sourceCardLki.asUpgrade().asInPlay().parentCard).title === 'Luke Skywalker' : false;
                },
                onTrue: AbilityHelper.immediateEffects.draw()
            })
        });

        registrar.addActionAbility({
            title: 'Draw a card if this upgrade is attached to a unit',
            immediateEffect: AbilityHelper.immediateEffects.draw((context) => ({
                // LKI migration, temporary: `context.source.parentCard` stays on the live card: the rewrite does not compile here.
                // D-40 moves it onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
                // Final form, roughly: `cardStates.getLastKnownProperties(context.source).asUpgrade().asInPlay().parentCard`.
                amount: (context.source.parentCard as IUnitCard) ? 1 : 0
            }))
        });

        registrar.addActionAbility({
            title: 'Draw a card if this upgrade is attached to a unit or you have the initiative',
            immediateEffect: AbilityHelper.immediateEffects.draw((context) => {
                const sourceCardLki = cardStates.getLastKnownProperties(context.source);
                return {
                    amount: sourceCardLki.asUpgrade().asInPlay().parentCard || context.player.hasInitiative() ? 1 : 0
                };
            })
        });

        registrar.addActionAbility({
            title: 'Deal 1 damage to a unit, unless this upgrade is attached to it',
            targetResolver: {
                cardTypeFilter: WildcardCardType.Unit,
                immediateEffect: AbilityHelper.immediateEffects.damage((context) => ({
                    // LKI migration, temporary: `context.source.parentCard` and `context.source.parentUnit` stay on the live card: they are compared with cards, which a reference never equals.
                    // D-40's flip compares references instead (long-term-project-docs/lki-migration-guide.md, "Card-valued members used as cards").
                    // Final form, roughly: `cardStates.getLastKnownProperties(context.source).asUpgrade().asInPlay().parentCard` and `cardStates.getLastKnownProperties(context.source).asUpgrade().asInPlay().parentUnit`.
                    amount: context.target !== context.source.parentCard && context.target !== context.source.parentUnit ? 1 : 0
                }))
            }
        });

        registrar.addActionAbility({
            title: 'Defeat attached unit and each upgrade on it',
            cost: AbilityHelper.costs.exhaustSelf(),
            immediateEffect: AbilityHelper.immediateEffects.defeat((context) => ({ target: this.attachedCards(context) }))
        });
    }

    private attachedCards(context: AbilityContext<UpgradeCard>) {
        // LKI migration, temporary: `context.source.parentCard` and `context.source.parentCard.upgrades` stay on the live card: they are used as cards, where the views give references.
        // D-40 moves them onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Card-valued members used as cards").
        // Final form, roughly: `cardStates.getLastKnownProperties(context.source).asUpgrade().asInPlay().parentCard` and `cardStates.getLastKnownProperties(cardStates.getLastKnownProperties(context.source).asUpgrade().asInPlay().parentCard).asUnit().asInPlay().upgrades`.
        return [context.source.parentCard, ...context.source.parentCard.upgrades];
    }
}

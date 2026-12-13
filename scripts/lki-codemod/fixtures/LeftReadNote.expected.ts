// A read the codemod leaves on the live card, other than a kept guard, gets a note saying why it stays, quoting it as
// the code below has it: here, optional chaining inside its receiver, which the rewrite cannot keep. Its final form
// reads a card that card code will hold as its current view directly, under the name the switches give it: the
// candidate, and the card a zone query gives, which keeps its `?.`. Two reads that need the same test name it once.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../core/card/NonLeaderUnitCard';
import type { IUnitCard } from '../../core/card/propertyMixins/UnitProperties';
import { KeywordName, WildcardZoneName } from '../../core/Constants';
import type { ICardStateGetter } from '../../core/lki/CardStateGetter';

export default class LeftReadNote extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return { id: 'fixture-left-read-note', internalName: 'fixture-left-read-note' };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addConstantAbility({
            title: 'Each friendly unit gains Overwhelm while attacking an enemy unit',
            targetZoneFilter: WildcardZoneName.AnyArena,
            // LKI migration, temporary: `card.activeAttack?.getSingleTarget().isUnit()` stays on the live card: the rewrite cannot keep its optional chaining.
            // D-40 moves it onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
            // Final form, roughly: `cardStates.getLastKnownProperties(cardCurrent.activeAttack.getSingleTarget()).isUnit()`, after a test that `cardCurrent.activeAttack` is there.
            matchTarget: (card, context) => card.isUnit() && card.controller === context.player && card.activeAttack?.getSingleTarget().isUnit(),
            ongoingEffect: AbilityHelper.ongoingEffects.gainKeyword(KeywordName.Overwhelm)
        });

        registrar.addActionAbility({
            title: 'Deal damage to a unit equal to the cost of the top card of your deck',
            targetResolver: {
                immediateEffect: AbilityHelper.immediateEffects.damage((context) => {
                    const topCardOfDeck = context.player.getTopCardOfDeck();
                    // LKI migration, temporary: `topCardOfDeck?.printedCost` stays on the live card: the rewrite cannot keep its optional chaining.
                    // D-40 moves it onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
                    // Final form, roughly: `topCardOfDeckCurrent?.asCosted().printedCost`.
                    return { amount: topCardOfDeck?.printedCost ?? 0 };
                })
            }
        });

        registrar.addWhenPlayedAbility({
            title: 'Deal damage to the opponent\'s base equal to the cost of the unit attacking a unit, if it has Sentinel',
            targetResolver: {
                immediateEffect: AbilityHelper.immediateEffects.damage((context) => ({ target: context.player.opponent.base, amount: this.attackerCost(context.target, cardStates) }))
            }
        });
    }

    private attackerCost(unit: IUnitCard, cardStates: ICardStateGetter): number {
        const unitCurrent = cardStates.getCurrentProperties(unit);
        // LKI migration, temporary: `unitCurrent.activeAttack?.attacker.hasSomeKeyword()` and `unitCurrent.activeAttack?.attacker.cost` stay on the live card: the rewrite cannot keep its optional chaining.
        // D-40 moves them onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
        // Final form, roughly: `cardStates.getLastKnownProperties(unitCurrent.activeAttack.attacker).hasSomeKeyword(KeywordName.Sentinel)` and `cardStates.getLastKnownProperties(unitCurrent.activeAttack.attacker).asUnit().cost`, after a test that `unitCurrent.activeAttack` is there.
        return unitCurrent.activeAttack?.attacker.hasSomeKeyword(KeywordName.Sentinel) ? unitCurrent.activeAttack?.attacker.cost ?? 0 : 0;
    }
}

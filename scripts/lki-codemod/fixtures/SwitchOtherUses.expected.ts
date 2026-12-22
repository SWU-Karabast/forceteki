// hand fix, input line 34: gives the candidate on as its value, which after the switch is a view: switch it by hand
// hand fix, input line 35: gives the candidate on as its value, which after the switch is a view: switch it by hand
// hand fix, input line 36: gives the candidate on as its value, which after the switch is a view: switch it by hand
// hand fix, input line 37: gives the candidate on as its value, which after the switch is a view: switch it by hand
// hand fix, input line 47: asks what the candidate is as an object, which a view answers differently: switch it by hand
// hand fix, input line 48: asks what the candidate is as an object, which a view answers differently: switch it by hand
// hand fix, input line 49: indexes the candidate, which after the switch is a view: switch it by hand
// hand fix, input line 50: the candidate is in parentheses alone, which the switch does not look through: switch it by hand
// hand fix, input line 59: hands the candidate to a constructor, which the switch does not look into: switch it by hand
// hand fix, input line 60: hands the candidate to `is()`, which takes a card and no reference: switch it by hand
// hand fix, input line 61: `Object.is` compares the candidate as `===` does, which is never true for a view against a card: use `is()`
// hand fix, input line 72: `indexOf` is given a position to search from, which `isOneOf()` does not take: switch it by hand
// hand fix, input line 73: `includes` is given a position to search from, which `isOneOf()` does not take: switch it by hand
// against views, line 76: Argument of type 'ICurrentUnitInPlayProperties' is not assignable to parameter of type 'Card'.
// against views, line 77: Argument of type 'ICurrentUnitInPlayProperties' is not assignable to parameter of type 'Card'.
// against views, line 89: Argument of type 'ICurrentUnitInPlayProperties' is not assignable to parameter of type 'Card'.
// against views, line 90: Argument of type 'ICurrentUnitInPlayProperties' is not assignable to parameter of type 'Card'.
// A candidate used where the switch cannot tell what a view would do is listed for a hand fix rather than left as it
// is: a value that `?:`, `??`, `||` or `&&` can give on (the condition of `?:` is only tested, and is left); asked
// what it is as an object (`instanceof`, `in`, indexing it, or in parentheses alone, which the switch does not look
// through); handed to `new`, to a member named as a view's comparison on a receiver that is not a view, or to
// `Object.is`, which compares as `===` does; and searched for from a position, which `isOneOf()` does not take. A
// view's own `is()`, typed or on an untyped receiver, is given the view as it is.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { AbilityContext } from '../../core/ability/AbilityContext';
import type { INonLeaderUnitAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import type { Card } from '../../core/card/Card';
import { NonLeaderUnitCard } from '../../core/card/NonLeaderUnitCard';
import { WildcardCardType } from '../../core/Constants';
import type { ICardStateGetter } from '../../core/lki/CardStateGetter';

/** A card chosen before, with a comparison named as a view's that takes a card. */
class ChosenCard {
    public constructor(private readonly card: Card) {}

    public is(card: Card): boolean {
        return this.card === card;
    }
}

export default class SwitchOtherUses extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return { id: 'fixture-switch-other-uses', internalName: 'fixture-switch-other-uses' };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addWhenPlayedAbility({
            title: 'Exhaust a unit other than the one chosen first',
            targetResolver: {
                cardTypeFilter: WildcardCardType.Unit,
                cardCondition: (cardCurrent, context) => context.targets.first !== (context.player.hasInitiative() ? cardCurrent : context.targets.second) &&
                  context.targets.first !== (context.targets.second ?? cardCurrent) &&
                  context.targets.first !== (context.targets.second || cardCurrent) &&
                  context.targets.first !== (context.player.hasInitiative() && cardCurrent) &&
                  context.targets.first !== (cardCurrent ? context.targets.second : null),
                immediateEffect: AbilityHelper.immediateEffects.exhaust()
            }
        });

        registrar.addOnAttackAbility({
            title: 'Exhaust a unique leader unit',
            targetResolver: {
                cardTypeFilter: WildcardCardType.Unit,
                cardCondition: (cardCurrent) => !(cardCurrent instanceof NonLeaderUnitCard) &&
                  'damage' in cardCurrent &&
                  cardCurrent['unique'] &&
                  (cardCurrent).isUnit(),
                immediateEffect: AbilityHelper.immediateEffects.exhaust()
            }
        });

        registrar.addWhenDefeatedAbility({
            title: 'Exhaust a unit not chosen before',
            targetResolver: {
                cardTypeFilter: WildcardCardType.Unit,
                cardCondition: (cardCurrent, context) => !new ChosenCard(cardCurrent).is(context.targets.first) &&
                  !new ChosenCard(context.targets.first).is(cardCurrent) &&
                  !Object.is(cardCurrent, context.targets.first) &&
                  !cardStates.getLastKnownProperties(context.targets.first).is(cardCurrent) &&
                  !context.targets.second.is(cardCurrent),
                immediateEffect: AbilityHelper.immediateEffects.exhaust()
            }
        });

        registrar.addActionAbility({
            title: 'Exhaust a unit not among the units chosen after the first',
            targetResolver: {
                cardTypeFilter: WildcardCardType.Unit,
                cardCondition: (cardCurrent, context) => this.chosenCards(context).indexOf(cardCurrent, 1) === -1 &&
                  !this.chosenCards(context).includes(cardCurrent, 1),
                immediateEffect: AbilityHelper.immediateEffects.exhaust()
            }
        });
    }

    private chosenCards(context: AbilityContext): Card[] {
        return context.targets.chosenCards;
    }
}

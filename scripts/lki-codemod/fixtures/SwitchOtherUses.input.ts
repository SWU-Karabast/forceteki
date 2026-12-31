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
                cardCondition: (card, context) => context.targets.first !== (context.player.hasInitiative() ? card : context.targets.second) &&
                  context.targets.first !== (context.targets.second ?? card) &&
                  context.targets.first !== (context.targets.second || card) &&
                  context.targets.first !== (context.player.hasInitiative() && card) &&
                  context.targets.first !== (card ? context.targets.second : null),
                immediateEffect: AbilityHelper.immediateEffects.exhaust()
            }
        });

        registrar.addOnAttackAbility({
            title: 'Exhaust a unique leader unit',
            targetResolver: {
                cardTypeFilter: WildcardCardType.Unit,
                cardCondition: (card) => !(card instanceof NonLeaderUnitCard) &&
                  'damage' in card &&
                  card['unique'] &&
                  (card).isUnit(),
                immediateEffect: AbilityHelper.immediateEffects.exhaust()
            }
        });

        registrar.addWhenDefeatedAbility({
            title: 'Exhaust a unit not chosen before',
            targetResolver: {
                cardTypeFilter: WildcardCardType.Unit,
                cardCondition: (card, context) => !new ChosenCard(card).is(context.targets.first) &&
                  !new ChosenCard(context.targets.first).is(card) &&
                  !Object.is(card, context.targets.first) &&
                  !cardStates.getLastKnownProperties(context.targets.first).is(card) &&
                  !context.targets.second.is(card),
                immediateEffect: AbilityHelper.immediateEffects.exhaust()
            }
        });

        registrar.addActionAbility({
            title: 'Exhaust a unit not among the units chosen after the first',
            targetResolver: {
                cardTypeFilter: WildcardCardType.Unit,
                cardCondition: (card, context) => this.chosenCards(context).indexOf(card, 1) === -1 &&
                  !this.chosenCards(context).includes(card, 1),
                immediateEffect: AbilityHelper.immediateEffects.exhaust()
            }
        });
    }

    private chosenCards(context: AbilityContext): Card[] {
        return context.targets.chosenCards;
    }
}

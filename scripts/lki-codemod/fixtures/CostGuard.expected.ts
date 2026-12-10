// `cost` only compiles on a `Card` that a guard or its type has narrowed, and the guard carries over to the local.
// An untyped receiver (`event.card`) might be a card with no cost, whose `cost` is `undefined` today: in a comparison
// the rewrite is `hasCost() && …`, false where `undefined <= 3` is false, and anywhere else
// `hasCost() ? cost : undefined`.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import type { Card } from '../../core/card/Card';
import { NonLeaderUnitCard } from '../../core/card/NonLeaderUnitCard';
import type { ICardStateGetter } from '../../core/lki/CardStateGetter';

export default class CostGuard extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return { id: 'fixture-cost-guard', internalName: 'fixture-cost-guard' };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addTriggeredAbility({
            title: 'When a card that costs 3 or less is defeated, draw a card',
            when: {
                onCardDefeated: (event) => this.costsThreeOrLess(event.card, cardStates)
            },
            immediateEffect: AbilityHelper.immediateEffects.draw()
        });

        registrar.addTriggeredAbility({
            title: 'When you play a card that costs 3 or less, deal damage equal to its cost to a unit',
            when: {
                onCardPlayed: (event, context) => {
                    const lastKnownEventCard = event.card ? cardStates.getLastKnownProperties(event.card) : undefined;
                    return event.player === context.player && (lastKnownEventCard.hasCost() && lastKnownEventCard.cost <= 3);
                }
            },
            targetResolver: {
                immediateEffect: AbilityHelper.immediateEffects.damage((context) => {
                    const lastKnownEventCard = cardStates.getLastKnownProperties(context.event.card);
                    return { amount: (lastKnownEventCard.hasCost() ? lastKnownEventCard.cost : undefined) };
                })
            }
        });
    }

    private costsThreeOrLess(card: Card, cardStates: ICardStateGetter): boolean {
        const lastKnownCard = cardStates.getLastKnownProperties(card);
        return lastKnownCard.hasCost() && lastKnownCard.cost <= 3;
    }
}

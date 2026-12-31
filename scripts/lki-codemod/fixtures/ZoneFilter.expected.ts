// A card that card code takes from a zone itself is a candidate too (F2), read directly, so the codemod leaves it as it
// is: in a zone helper's `condition`; in a callback over a zone's cards or over some of them (`filter`, `slice`, `sort`,
// …), as Doctor Aphra's is; and in a loop over a constant or a helper's parameter that holds them, as For A Cause I
// Believe In's is. An event's cards are not a zone's: D-40 makes them references, so a callback over them reads its card
// through the getter, as Scanning Officer's does.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import type { Card } from '../../core/card/Card';
import { NonLeaderUnitCard } from '../../core/card/NonLeaderUnitCard';
import { Aspect, Trait } from '../../core/Constants';
import type { ICardStateGetter } from '../../core/lki/CardStateGetter';

export default class ZoneFilter extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return { id: 'fixture-zone-filter', internalName: 'fixture-zone-filter' };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addWhenPlayedAbility({
            title: 'Draw a card for each Rebel unit you control and each unit in your discard pile',
            immediateEffect: AbilityHelper.immediateEffects.draw((context) => ({
                amount: context.player.getArenaUnits({ condition: (unit) => unit.hasSomeTrait(Trait.Rebel) }).length +
                  context.player.discardZone.cards.filter((card) => card.isUnit()).length
            }))
        });

        registrar.addWhenDefeatedAbility({
            title: 'Draw a card. If it is a unit, draw another',
            immediateEffect: AbilityHelper.immediateEffects.draw(),
            then: (thenContext) => ({
                title: 'Draw a card',
                thenCondition: () => thenContext.events[0].cards.some((card) => cardStates.getLastKnownProperties(card).isUnit()),
                immediateEffect: AbilityHelper.immediateEffects.draw()
            })
        });

        registrar.addOnAttackAbility({
            title: 'Deal damage to a unit equal to the number of different costs in your discard pile and of Heroism cards on top of your deck',
            targetResolver: {
                immediateEffect: AbilityHelper.immediateEffects.damage((context) => {
                    const topCards = context.player.getTopCardsOfDeck(3);
                    return {
                        amount: new Set(context.player.discardZone.cards.filter((card) => card.hasCost()).map((card) => card.cost)).size +
                          this.heroismCount(topCards)
                    };
                })
            }
        });
    }

    private heroismCount(cards: Card[]): number {
        let count = 0;
        for (const card of cards) {
            if (card.aspects.includes(Aspect.Heroism)) {
                count++;
            }
        }
        return count;
    }
}

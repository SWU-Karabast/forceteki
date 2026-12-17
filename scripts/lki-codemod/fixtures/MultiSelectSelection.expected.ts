// The cards a multi-select has selected are candidates too (D-38), read directly however card code reaches them: the
// element of a callback over the selection, a card taken from it by its index (Restock's shape), the element of a
// callback over it in a helper method that every call passes the selection (Finalizer's), and a loop over the selection
// and the candidate together in such a helper (`concat`, U-Wing Reinforcement's). The codemod leaves them all as they
// are.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { IEventAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import type { Card } from '../../core/card/Card';
import { EventCard } from '../../core/card/EventCard';
import type { ZoneName } from '../../core/Constants';
import { TargetMode, WildcardCardType } from '../../core/Constants';

export default class MultiSelectSelection extends EventCard {
    protected override getImplementationId() {
        return { id: 'fixture-multi-select-selection', internalName: 'fixture-multi-select-selection' };
    }

    public override setupCardAbilities(registrar: IEventAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.setEventAbility({
            title: 'Exhaust up to 4 units with different names and combined cost 8 or less, owned by one player, and at most 2 in each arena',
            targetResolver: {
                mode: TargetMode.UpTo,
                numCards: 4,
                cardTypeFilter: WildcardCardType.Unit,
                multiSelectCardCondition: (card, selectedCards) =>
                    selectedCards.every((selectedCard) => selectedCard.title !== card.title) &&
                    this.isSameOwner(card, selectedCards) &&
                    this.countSelectedInZone(selectedCards, card.zoneName) < 2 &&
                    this.costSum(selectedCards.concat(card)) <= 8,
                immediateEffect: AbilityHelper.immediateEffects.exhaust()
            }
        });
    }

    private isSameOwner(card: Card, selectedCards: Card[]): boolean {
        return selectedCards.length === 0 || card.owner === selectedCards[0].owner;
    }

    private countSelectedInZone(selectedCards: Card[], zoneName: ZoneName): number {
        return selectedCards.filter((selectedCard) => selectedCard.zoneName === zoneName).length;
    }

    private costSum(cards: Card[]): number {
        let sum = 0;
        for (const card of cards) {
            sum += card.isUnit() ? card.cost : 0;
        }
        return sum;
    }
}

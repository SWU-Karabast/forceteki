// A helper method that reads a card gets a `cardStates` parameter, and each call to it passes `cardStates` on.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import type { Card } from '../../core/card/Card';
import { NonLeaderUnitCard } from '../../core/card/NonLeaderUnitCard';
import { Trait } from '../../core/Constants';
import type { ICardStateGetter } from '../../core/lki/CardStateGetter';

export default class HelperThreading extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return { id: 'fixture-helper-threading', internalName: 'fixture-helper-threading' };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addWhenPlayedAbility({
            title: 'Exhaust a unit with a Rebel or Imperial trait',
            targetResolver: {
                cardCondition: (card) => this.isFactionUnit(card, cardStates),
                immediateEffect: AbilityHelper.immediateEffects.exhaust()
            }
        });
    }

    private isFactionUnit(card: Card, cardStates: ICardStateGetter): boolean {
        const currentCard = cardStates.getCurrentProperties(card);
        return currentCard.isUnit() && currentCard.hasSomeTrait([Trait.Rebel, Trait.Imperial]);
    }
}

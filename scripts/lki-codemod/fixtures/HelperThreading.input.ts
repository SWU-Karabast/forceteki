// A helper method that reads a card gets a `cardStates` parameter, and each call to it passes `cardStates` on.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import type { Card } from '../../core/card/Card';
import { NonLeaderUnitCard } from '../../core/card/NonLeaderUnitCard';
import { Trait } from '../../core/Constants';

export default class HelperThreading extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return { id: 'fixture-helper-threading', internalName: 'fixture-helper-threading' };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addTriggeredAbility({
            title: 'When a Rebel or Imperial unit is played or defeated, give an Experience token to this unit',
            when: {
                onCardPlayed: (event) => this.isFactionUnit(event.card),
                onCardDefeated: (event) => this.isFactionUnit(event.card)
            },
            immediateEffect: AbilityHelper.immediateEffects.giveExperience()
        });
    }

    private isFactionUnit(card: Card): boolean {
        return card.isUnit() && card.hasSomeTrait([Trait.Rebel, Trait.Imperial]);
    }
}

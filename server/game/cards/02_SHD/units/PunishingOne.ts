import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import type { ICardStateGetter } from '../../../core/lki/CardStateGetter';

export default class PunishingOne extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: '8687233791',
            internalName: 'punishing-one#dengars-jumpmaster',
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addTriggeredAbility({
            title: 'Ready this unit',
            when: {
                onCardDefeated: (event, context) => {
                    const lastKnownEventCard = cardStates.getLastKnownProperties(event.card);
                    return lastKnownEventCard.isUnit() &&
                      lastKnownEventCard.wasInPlay() &&
                      lastKnownEventCard.isUpgraded() &&
                      lastKnownEventCard.controller !== context.player;
                },
            },
            optional: true,
            immediateEffect: AbilityHelper.immediateEffects.ready(),
            limit: AbilityHelper.limit.perRound(1)
        });
    }
}

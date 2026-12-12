import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import type { ICardStateGetter } from '../../../core/lki/CardStateGetter';

export default class TobiasBeckettITrustNoOne extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: '3010720738',
            internalName: 'tobias-beckett#i-trust-no-one'
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addTriggeredAbility({
            title: 'Exhaust a unit that costs the same as or less than the non-unit card you played',
            when: {
                onCardPlayed: (event, context) => event.player === context.player && !cardStates.getLastKnownProperties(event.card).isUnit(),
            },
            optional: true,
            limit: AbilityHelper.limit.perRound(1),
            targetResolver: {
                cardCondition: (card, context) => {
                    if (!card.isUnit()) {
                        return false;
                    }
                    const cardLki = cardStates.getLastKnownProperties(context.event.card);
                    return cardLki.hasCost() && card.cost <= cardLki.cost;
                },
                immediateEffect: AbilityHelper.immediateEffects.exhaust()
            }
        });
    }
}

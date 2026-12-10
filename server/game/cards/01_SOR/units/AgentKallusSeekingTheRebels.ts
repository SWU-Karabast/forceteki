import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import { EnumHelpers } from '../../../core/utils/EnumHelpers.js';
import type { ICardStateGetter } from '../../../core/lki/CardStateGetter';

export default class AgentKallusSeekingTheRebels extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: '2649829005',
            internalName: 'agent-kallus#seeking-the-rebels',
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addTriggeredAbility({
            title: 'Draw a card',
            optional: true,
            when: {
                onCardDefeated: (event, context) =>
                    EnumHelpers.isUnit(event.lastKnownInformation.type) &&
                    cardStates.getLastKnownProperties(event.card).unique &&
                    event.card !== context.source
            },
            immediateEffect: AbilityHelper.immediateEffects.draw(),
            limit: AbilityHelper.limit.perRound(1)
        });
    }
}

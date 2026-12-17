import type { IAbilityHelper } from '../../../AbilityHelper';
import type { ILeaderUnitAbilityRegistrar, ILeaderUnitLeaderSideAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { LeaderUnitCard } from '../../../core/card/LeaderUnitCard';
import { RelativePlayer } from '../../../core/Constants';
import type { ICardStateGetter } from '../../../core/lki/CardStateGetter';

export default class TheMandalorianSwornToTheCreed extends LeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: '9005139831',
            internalName: 'the-mandalorian#sworn-to-the-creed',
        };
    }

    protected override setupLeaderSideAbilities(registrar: ILeaderUnitLeaderSideAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addTriggeredAbility({
            title: 'Exhaust this leader to exhaust an enemy unit with 4 or less remaining HP',
            optional: true,
            when: {
                onCardPlayed: (event, context) => event.player === context.player && cardStates.getLastKnownProperties(event.card).isUpgrade()
            },
            immediateEffect: AbilityHelper.immediateEffects.exhaust(),
            ifYouDo: {
                title: 'Exhaust an enemy unit with 4 or less remaining HP',
                targetResolver: {
                    controller: RelativePlayer.Opponent,
                    cardCondition: (card) => card.isUnit() && card.remainingHp <= 4,
                    immediateEffect: AbilityHelper.immediateEffects.exhaust()
                },
            }
        });
    }

    protected override setupLeaderUnitSideAbilities(registrar: ILeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addTriggeredAbility({
            title: 'Exhaust an enemy unit with 6 or less remaining HP',
            optional: true,
            when: {
                onCardPlayed: (event, context) => event.player === context.player && cardStates.getLastKnownProperties(event.card).isUpgrade()
            },
            targetResolver: {
                controller: RelativePlayer.Opponent,
                cardCondition: (card) => card.isUnit() && card.remainingHp <= 6,
                immediateEffect: AbilityHelper.immediateEffects.exhaust()
            },
        });
    }
}

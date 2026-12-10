import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import { ZoneName, RelativePlayer } from '../../../core/Constants';
import type { ICardStateGetter } from '../../../core/lki/CardStateGetter';

export default class CrosshairFollowingOrders extends NonLeaderUnitCard {
    protected override getImplementationId () {
        return {
            id: '1885628519',
            internalName: 'crosshair#following-orders'
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addActionAbility({
            title: 'Get +1/+0 for this phase',
            cost: AbilityHelper.costs.abilityActivationResourceCost(2),
            immediateEffect: AbilityHelper.immediateEffects.forThisPhaseCardEffect({
                effect: AbilityHelper.ongoingEffects.modifyStats({ power: 1, hp: 0 })
            })
        });

        registrar.addActionAbility({
            title: 'Deal damage equal to his power to an enemy ground unit',
            cost: AbilityHelper.costs.exhaustSelf(),
            targetResolver: {
                controller: RelativePlayer.Opponent,
                zoneFilter: ZoneName.GroundArena,
                immediateEffect: AbilityHelper.immediateEffects.damage((context) => ({
                    amount: cardStates.getLastKnownProperties(context.source).asUnit()
                        .asInPlay().power,
                    source: context.source,
                }))
            }
        });
    }
}

import type { IAbilityHelper } from '../../../AbilityHelper';
import { EnumHelpers } from '../../../core/utils/EnumHelpers';
import { EventCard } from '../../../core/card/EventCard';
import type { IEventAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { CostAdjustType } from '../../../core/cost/CostAdjuster';
import { WildcardCardType } from '../../../core/Constants';
import type { ICardStateGetter } from '../../../core/lki/CardStateGetter';

export default class ANewAdventure extends EventCard {
    protected override getImplementationId() {
        return {
            id: '4717189843',
            internalName: 'a-new-adventure',
        };
    }

    public override setupCardAbilities(registrar: IEventAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.setEventAbility({
            title: 'Return a non-leader unit that costs 6 or less to its owner\'s hand',
            targetResolver: {
                cardCondition: (card) => card.isNonLeaderUnit() && card.cost <= 6,
                immediateEffect: AbilityHelper.immediateEffects.returnToHand()
            },
            then: (thenContext) => {
                const lastKnownTarget = thenContext.target ? cardStates.getLastKnownProperties(thenContext.target) : undefined;
                return {
                    title: `Play ${lastKnownTarget?.title} for free`,
                    optional: true,
                    // TODO: Update this to use a GameSystem that lets the opponent play a card
                    canBeTriggeredBy: EnumHelpers.asRelativePlayer(thenContext.player, lastKnownTarget?.controller),
                    immediateEffect: AbilityHelper.immediateEffects.playCardFromHand({
                        target: thenContext.target,
                        playAsType: WildcardCardType.Unit,
                        adjustCost: {
                            costAdjustType: CostAdjustType.Free,
                        }
                    })
                };
            }
        });
    }
}

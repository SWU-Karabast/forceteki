import type { IAbilityHelper } from '../../../AbilityHelper';
import { EventCard } from '../../../core/card/EventCard';
import type { IEventAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { RelativePlayer, WildcardCardType, WildcardRelativePlayer } from '../../../core/Constants';
import type { ICardStateGetter } from '../../../core/lki/CardStateGetter';

export default class OverwhelmingBarrage extends EventCard {
    protected override getImplementationId () {
        return {
            id: '1900571801',
            internalName: 'overwhelming-barrage',
        };
    }

    public override setupCardAbilities(registrar: IEventAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.setEventAbility({
            title: 'Give a friendly unit +2/+2 for this phase',
            targetResolver: {
                cardTypeFilter: WildcardCardType.Unit,
                controller: RelativePlayer.Self,
                immediateEffect: AbilityHelper.immediateEffects.forThisPhaseCardEffect({
                    effect: AbilityHelper.ongoingEffects.modifyStats({ power: 2, hp: 2 })
                })
            },
            then: (thenContext) => {
                const lastKnownTarget = thenContext.target ? cardStates.getLastKnownProperties(thenContext.target) : undefined;
                return {
                    title: 'Deal damage equal to the unit\'s power divided as you choose among any number of other units',
                    thenCondition: (context) => context.target != null,
                    immediateEffect: AbilityHelper.immediateEffects.distributeDamageAmong({
                        amountToDistribute: lastKnownTarget?.asUnit().asInPlay().power,
                        canChooseNoTargets: true,
                        controller: WildcardRelativePlayer.Any,
                        cardTypeFilter: WildcardCardType.Unit,
                        cardCondition: (card) => card !== thenContext.target,
                        source: thenContext.target
                    })
                };
            }
        });
    }
}

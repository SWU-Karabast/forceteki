import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import { PlayType, WildcardCardType } from '../../../core/Constants';
import { CostAdjustType } from '../../../core/cost/CostAdjuster';
import type { ICardStateGetter } from '../../../core/lki/CardStateGetter';

export default class StolenLandspeeder extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: '7642980906',
            internalName: 'stolen-landspeeder'
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addTriggeredAbility({
            title: 'An opponent takes control of it',
            when: {
                whenPlayed: true,
            },
            immediateEffect: AbilityHelper.immediateEffects.conditional({
                condition: (context) => context.event.playType === PlayType.PlayFromHand,
                onTrue: AbilityHelper.immediateEffects.takeControlOfUnit((context) => ({
                    newController: context.player.opponent
                })),
            })
        });

        registrar.addBountyAbility({
            title: 'If you own this unit, play it from your discard pile for free and give an Experience token to it',
            immediateEffect: AbilityHelper.immediateEffects.conditional({
                condition: (context) => cardStates.getLastKnownProperties(context.source).owner === context.player,
                onTrue: AbilityHelper.immediateEffects.playCardFromOutOfPlay({
                    adjustCost: { costAdjustType: CostAdjustType.Free },
                    playAsType: WildcardCardType.Unit,
                    enterPlayEffect: AbilityHelper.immediateEffects.giveExperience(),
                }),
            })
        });
    }
}

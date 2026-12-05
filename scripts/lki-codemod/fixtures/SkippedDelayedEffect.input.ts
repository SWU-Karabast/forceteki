// A file that creates a delayed effect is skipped whole: the effect spans an action boundary, and it is migrated by
// hand in phase 4 (SC-20).
import type { IAbilityHelper } from '../../AbilityHelper';
import type { IEventAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import { EventCard } from '../../core/card/EventCard';
import { PhaseName, WildcardCardType } from '../../core/Constants';

export default class SkippedDelayedEffect extends EventCard {
    protected override getImplementationId() {
        return { id: 'fixture-skipped-delayed-effect', internalName: 'fixture-skipped-delayed-effect' };
    }

    public override setupCardAbilities(registrar: IEventAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.setEventAbility({
            title: 'Take control of a non-leader unit. At the start of the regroup phase, its owner takes control of it.',
            targetResolver: {
                cardTypeFilter: WildcardCardType.NonLeaderUnit,
                cardCondition: (card) => card.isUnit() && card.cost <= 4,
                immediateEffect: AbilityHelper.immediateEffects.simultaneous([
                    AbilityHelper.immediateEffects.takeControlOfUnit((context) => ({ newController: context.player })),
                    AbilityHelper.immediateEffects.delayedCardEffect((context) => ({
                        title: 'Owner takes control',
                        when: {
                            onPhaseStarted: (context) => context.phase === PhaseName.Regroup
                        },
                        effectDescription: 'apply an effect that will give control to its owner at the start of the regroup phase',
                        immediateEffect: AbilityHelper.immediateEffects.takeControlOfUnit({ newController: context.target.owner })
                    }))
                ])
            }
        });
    }
}

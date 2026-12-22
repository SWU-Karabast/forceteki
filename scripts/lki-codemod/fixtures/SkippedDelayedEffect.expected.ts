// skipped: creates a delayed effect, which spans an action boundary (SC-20): migrated by hand in phase 4
// A file that creates a delayed effect is skipped whole: the effect spans an action boundary, and it is migrated by
// hand in phase 4 (SC-20).
import type { IAbilityHelper } from '../../AbilityHelper';
import type { IEventAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import { EventCard } from '../../core/card/EventCard';
import { PhaseName, WildcardCardType } from '../../core/Constants';

// LKI migration, temporary: this card creates a delayed effect, which runs in a later action (SC-20), so the
// codemod skips it and its reads of cards stay on the live card. Phase 4 migrates them by hand
// (long-term-project-docs/lki-migration-guide.md, "Files the codemod skips").
// Final form, roughly: each read goes through the getter: `cardStates.getLastKnownProperties(card)` for the card as it was when the effect was created, `cardStates.getCurrentProperties(card)` for the card as it is when the effect runs; phase 4 decides which for each read (SC-20).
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

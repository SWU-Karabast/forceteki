import type { IAbilityHelper } from '../../../AbilityHelper';
import { EventCard } from '../../../core/card/EventCard';
import type { IEventAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { PhaseName, WildcardCardType } from '../../../core/Constants';

// LKI migration, temporary: this card creates a delayed effect, which runs in a later action (SC-20), so the
// codemod skips it and its reads of cards stay on the live card. Phase 4 migrates them by hand
// (long-term-project-docs/lki-migration-guide.md, "Files the codemod skips").
// Final form, roughly: each read goes through the getter: `cardStates.getLastKnownProperties(card)` for the card as it was when the effect was created, `cardStates.getCurrentProperties(card)` for the card as it is when the effect runs; phase 4 decides which for each read (SC-20).
export default class ChangeOfHeart extends EventCard {
    protected override getImplementationId() {
        return {
            id: '1626462639',
            internalName: 'change-of-heart',
        };
    }

    public override setupCardAbilities(registrar: IEventAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.setEventAbility({
            title: 'Take control of a non-leader unit. At the start of the regroup phase, its owner takes control of it.',
            targetResolver: {
                cardTypeFilter: WildcardCardType.NonLeaderUnit,
                immediateEffect: AbilityHelper.immediateEffects.simultaneous([
                    AbilityHelper.immediateEffects.takeControlOfUnit((context) => ({
                        newController: context.player,
                    })),
                    AbilityHelper.immediateEffects.delayedCardEffect((context) => ({
                        title: 'Owner takes control',
                        when: {
                            onPhaseStarted: (context) => context.phase === PhaseName.Regroup
                        },
                        effectDescription: 'apply an effect that will give control to its owner at the start of the regroup phase',
                        immediateEffect: AbilityHelper.immediateEffects.takeControlOfUnit({
                            newController: context.target.owner,
                            excludeLeaderUnit: false,
                        })
                    }))
                ])
            }
        });
    }
}

import type { IAbilityHelper } from '../../../AbilityHelper';
import { EventCard } from '../../../core/card/EventCard';
import type { IEventAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { PhaseName } from '../../../core/Constants';

// LKI migration, temporary: this card creates a delayed effect, which runs in a later action (SC-20), so the
// codemod skips it and its reads of cards stay on the live card. Phase 4 migrates them by hand
// (long-term-project-docs/lki-migration-guide.md, "Files the codemod skips").
// Final form, roughly: each read goes through the getter: `cardStates.getLastKnownProperties(card)` for the card as it was when the effect was created, `cardStates.getCurrentProperties(card)` for the card as it is when the effect runs; phase 4 decides which for each read (SC-20).
export default class FinalShowdown extends EventCard {
    protected override getImplementationId () {
        return {
            id: '1910812527',
            internalName: 'final-showdown',
        };
    }

    public override setupCardAbilities(registrar: IEventAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.setEventAbility({
            title: 'Ready each unit you control. At the start of the regroup phase, you lose the game',
            immediateEffect: AbilityHelper.immediateEffects.simultaneous([
                AbilityHelper.immediateEffects.ready((context) => ({
                    target: context.player.getArenaUnits(),
                })),
                AbilityHelper.immediateEffects.delayedPlayerEffect((context) => ({
                    title: 'You lose the game',
                    when: {
                        onPhaseStarted: (context) => context.phase === PhaseName.Regroup
                    },
                    effectDescription: 'lose the game at the start of the regroup phase',
                    immediateEffect: AbilityHelper.immediateEffects.loseGame({
                        target: context.player
                    })
                })),
            ]),
        });
    }
}

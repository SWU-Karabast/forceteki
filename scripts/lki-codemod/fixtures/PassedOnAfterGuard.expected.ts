// The card is passed to a watcher after `card.isUnit()` narrowed it to a unit. The guard stays on the card, so the
// watcher still receives a unit, and the helper's only read is that guard, so nothing else changes.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import type { Card } from '../../core/card/Card';
import { NonLeaderUnitCard } from '../../core/card/NonLeaderUnitCard';
import type { StateWatcherRegistrar } from '../../core/stateWatcher/StateWatcherRegistrar';
import type { CardsDefeatedThisPhaseWatcher } from '../../stateWatchers/CardsDefeatedThisPhaseWatcher';

export default class PassedOnAfterGuard extends NonLeaderUnitCard {
    private cardsDefeatedThisPhaseWatcher: CardsDefeatedThisPhaseWatcher;

    protected override getImplementationId() {
        return { id: 'fixture-passed-on-after-guard', internalName: 'fixture-passed-on-after-guard' };
    }

    protected override setupStateWatchers(registrar: StateWatcherRegistrar, AbilityHelper: IAbilityHelper): void {
        this.cardsDefeatedThisPhaseWatcher = AbilityHelper.stateWatchers.cardsDefeatedThisPhase();
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addTriggeredAbility({
            title: 'When a unit that was defeated this phase is played, give an Experience token to this unit',
            when: {
                onCardPlayed: (event) => this.wasDefeatedThisPhase(event.card)
            },
            immediateEffect: AbilityHelper.immediateEffects.giveExperience()
        });
    }

    private wasDefeatedThisPhase(card: Card): boolean {
        // LKI migration, temporary: `card.isUnit()` stays on the live card to narrow it for passing `card` to `wasDefeatedThisPhase()`.
        // D-40 moves it onto the view with the use it narrows for (long-term-project-docs/lki-migration-guide.md, "Checks kept on the live card").
        // Final form, roughly: `cardStates.getLastKnownProperties(card).isUnit()`.
        return card.isUnit() && this.cardsDefeatedThisPhaseWatcher.wasDefeatedThisPhase(card);
    }
}

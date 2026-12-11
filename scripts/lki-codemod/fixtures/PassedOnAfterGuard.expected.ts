// The candidate is passed to a watcher after `card.isUnit()` narrowed it to a unit (Spark of Hope's shape). The guard
// stays on the card, so the watcher still receives a unit, and the function's only read is that guard.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { IEventAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import { EventCard } from '../../core/card/EventCard';
import type { StateWatcherRegistrar } from '../../core/stateWatcher/StateWatcherRegistrar';
import { ZoneName } from '../../core/Constants';
import type { CardsDefeatedThisPhaseWatcher } from '../../stateWatchers/CardsDefeatedThisPhaseWatcher';
import type { ICardStateGetter } from '../../core/lki/CardStateGetter';

export default class PassedOnAfterGuard extends EventCard {
    private cardsDefeatedThisPhaseWatcher: CardsDefeatedThisPhaseWatcher;

    protected override getImplementationId() {
        return { id: 'fixture-passed-on-after-guard', internalName: 'fixture-passed-on-after-guard' };
    }

    protected override setupStateWatchers(registrar: StateWatcherRegistrar, AbilityHelper: IAbilityHelper): void {
        this.cardsDefeatedThisPhaseWatcher = AbilityHelper.stateWatchers.cardsDefeatedThisPhase();
    }

    public override setupCardAbilities(registrar: IEventAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.setEventAbility({
            title: 'Return a unit that was defeated this phase and costs 3 or less to your hand',
            targetResolver: {
                zoneFilter: ZoneName.Discard,
                // LKI migration, temporary: `card.isUnit()` stays on the live card to narrow it for passing `card` to `wasDefeatedThisPhase()`.
                // Phase 4 moves it onto the view (long-term-project-docs/lki-migration-guide.md, "Checks kept on the live card").
                cardCondition: (card) => card.isUnit() && cardStates.getCurrentProperties(card).asUnit().cost <= 3 && this.cardsDefeatedThisPhaseWatcher.wasDefeatedThisPhase(card),
                immediateEffect: AbilityHelper.immediateEffects.returnToHand()
            }
        });
    }
}

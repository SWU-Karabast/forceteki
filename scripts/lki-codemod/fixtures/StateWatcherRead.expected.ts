// `setupStateWatchers` does not receive `cardStates`, so a read there is left as it is and reported. The read in the
// setup method next to it is rewritten.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../core/card/NonLeaderUnitCard';
import type { StateWatcherRegistrar } from '../../core/stateWatcher/StateWatcherRegistrar';
import type { CardsDefeatedThisPhaseWatcher } from '../../stateWatchers/CardsDefeatedThisPhaseWatcher';
import type { ICardStateGetter } from '../../core/lki/CardStateGetter';

export default class StateWatcherRead extends NonLeaderUnitCard {
    private cardsDefeatedThisPhaseWatcher: CardsDefeatedThisPhaseWatcher;
    private printedTitle: string;

    protected override getImplementationId() {
        return { id: 'fixture-state-watcher-read', internalName: 'fixture-state-watcher-read' };
    }

    protected override setupStateWatchers(registrar: StateWatcherRegistrar, AbilityHelper: IAbilityHelper): void {
        this.cardsDefeatedThisPhaseWatcher = AbilityHelper.stateWatchers.cardsDefeatedThisPhase();
        // LKI migration, temporary: `this.title` stays on the live card: `setupStateWatchers` does not receive `cardStates`.
        // D-40 moves it onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
        // Final form: not known yet: no decision gives this code the getter (the decisions doc's open decision on the codemod's note on a read in engine code in a card file).
        this.printedTitle = this.title;
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addWhenPlayedAbility({
            title: 'Draw a card if this unit still has its printed title',
            immediateEffect: AbilityHelper.immediateEffects.conditional({
                condition: (context) => cardStates.getLastKnownProperties(context.source).title === this.printedTitle,
                onTrue: AbilityHelper.immediateEffects.draw()
            })
        });
    }
}

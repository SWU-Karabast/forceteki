// An in-play id read on a card (`inPlayId`, `mostRecentInPlayId`, and `identityId`, the counter behind both), with which
// card code tells two copies of a card apart by hand, stays on the live card, with a note: the views have no in-play
// id, and D-40's flip compares references instead. Not one read on a candidate, which is read directly, nor a state
// watcher entry's, which is not a card.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../core/card/NonLeaderUnitCard';
import { KeywordName, ZoneName } from '../../core/Constants';
import type { StateWatcherRegistrar } from '../../core/stateWatcher/StateWatcherRegistrar';
import type { CardsDiscardedThisPhaseWatcher } from '../../stateWatchers/CardsDiscardedThisPhaseWatcher';
import type { CardsPlayedThisPhaseWatcher } from '../../stateWatchers/CardsPlayedThisPhaseWatcher';

export default class InPlayIdNote extends NonLeaderUnitCard {
    private cardsPlayedThisPhaseWatcher: CardsPlayedThisPhaseWatcher;
    private cardsDiscardedThisPhaseWatcher: CardsDiscardedThisPhaseWatcher;

    protected override getImplementationId() {
        return { id: 'fixture-in-play-id-note', internalName: 'fixture-in-play-id-note' };
    }

    protected override setupStateWatchers(registrar: StateWatcherRegistrar, AbilityHelper: IAbilityHelper): void {
        this.cardsPlayedThisPhaseWatcher = AbilityHelper.stateWatchers.cardsPlayedThisPhase();
        this.cardsDiscardedThisPhaseWatcher = AbilityHelper.stateWatchers.cardsDiscardedThisPhase();
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addWhenPlayedAbility({
            title: 'Give one experience for each other card you played this phase',
            immediateEffect: AbilityHelper.immediateEffects.giveExperience((context) => {
                // LKI migration, temporary: `context.source.inPlayId` stays on the live card: it tells copies apart by hand, and the views have no in-play id.
                // D-40's flip compares references instead (long-term-project-docs/lki-migration-guide.md, "In-play ids compared by hand").
                // Final form, roughly: `cardPlay.card !== context.source`.
                const otherCardsPlayed = this.cardsPlayedThisPhaseWatcher.getCardsPlayed((cardPlay) =>
                    cardPlay.playedBy === context.player &&
                    (cardPlay.card !== context.source || cardPlay.inPlayId !== context.source.inPlayId)
                );
                return { amount: otherCardsPlayed.length };
            })
        });

        registrar.addConstantAbility({
            title: `This unit gains ${KeywordName.Ambush} if it was played from hand or discarded from hand this phase`,
            // LKI migration, temporary: `context.source.inPlayId` and `context.source.mostRecentInPlayId` stay on the live card: they tell copies apart by hand, and the views have no in-play id.
            // D-40's flip compares references instead (long-term-project-docs/lki-migration-guide.md, "In-play ids compared by hand").
            // Final form, roughly: `entry.card === context.source`.
            condition: (context) => this.cardsPlayedThisPhaseWatcher.someCardPlayed((entry) => entry.card === context.source && entry.inPlayId === context.source.inPlayId) ||
              this.cardsDiscardedThisPhaseWatcher.getCurrentValue().some((entry) => entry.card === context.source && entry.discardedPlayId === context.source.mostRecentInPlayId &&
                entry.discardedFromZone === ZoneName.Hand),
            ongoingEffect: AbilityHelper.ongoingEffects.gainKeyword(KeywordName.Ambush)
        });

        registrar.addConstantAbility({
            title: 'Each friendly unit played this phase gets +1/+0',
            matchTarget: (card, context) => card.controller === context.player &&
              this.cardsPlayedThisPhaseWatcher.someCardPlayed((entry) => entry.card === card && card.canBeInPlay() && entry.inPlayId === card.inPlayId),
            ongoingEffect: AbilityHelper.ongoingEffects.modifyStats({ power: 1, hp: 0 })
        });

        registrar.addConstantAbility({
            title: 'This unit gets +0/+1 while it is the copy you played this phase',
            // LKI migration, temporary: `context.source.identityId` stays on the live card: it tells copies apart by hand, and the views have no in-play id.
            // D-40's flip compares references instead (long-term-project-docs/lki-migration-guide.md, "In-play ids compared by hand").
            // Final form, roughly: `entry.card === context.source`.
            condition: (context) => this.cardsPlayedThisPhaseWatcher.someCardPlayed((entry) => entry.card === context.source && entry.inPlayId === context.source.identityId),
            matchTarget: (card, context) => card === context.source,
            ongoingEffect: AbilityHelper.ongoingEffects.modifyStats({ power: 0, hp: 1 })
        });
    }
}

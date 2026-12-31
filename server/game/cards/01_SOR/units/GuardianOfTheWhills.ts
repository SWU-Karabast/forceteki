import type { IAbilityHelper } from '../../../AbilityHelper';
import type { Card } from '../../../core/card/Card';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import type { StateWatcherRegistrar } from '../../../core/stateWatcher/StateWatcherRegistrar';
import type { CardsPlayedThisPhaseWatcher } from '../../../stateWatchers/CardsPlayedThisPhaseWatcher';
import { Contract } from '../../../core/utils/Contract';
import { TextHelper } from '../../../core/utils/TextHelper';
import type { ICardStateGetter } from '../../../core/lki/CardStateGetter';

export default class GuardianOfTheWhills extends NonLeaderUnitCard {
    private cardsPlayedThisPhaseWatcher: CardsPlayedThisPhaseWatcher;

    protected override getImplementationId() {
        return {
            id: '4166047484',
            internalName: 'guardian-of-the-whills'
        };
    }

    protected override setupStateWatchers(registrar: StateWatcherRegistrar, AbilityHelper: IAbilityHelper): void {
        this.cardsPlayedThisPhaseWatcher = AbilityHelper.stateWatchers.cardsPlayedThisPhase();
    }

    private isFirstUpgradePlayedOnThisCopy(card: Card, adjusterSource: Card, cardStates: ICardStateGetter): boolean {
        // LKI migration, temporary: `adjusterSource.isUnit()` stays on the live card to narrow it for `adjusterSource.inPlayId`.
        // D-40 moves it onto the view with the use it narrows for (long-term-project-docs/lki-migration-guide.md, "Checks kept on the live card").
        // Final form, roughly: `cardStates.getLastKnownProperties(adjusterSource).isUnit()`.
        Contract.assertTrue(adjusterSource.isUnit());

        // LKI migration, temporary: `adjusterSource.inPlayId` stays on the live card: it tells copies apart by hand, and the views have no in-play id.
        // D-40's flip compares references instead (long-term-project-docs/lki-migration-guide.md, "In-play ids compared by hand").
        // Final form, roughly: `playedCardEntry.parentCard === adjusterSource`.
        return !this.cardsPlayedThisPhaseWatcher.someCardPlayed((playedCardEntry) =>
            cardStates.getLastKnownProperties(playedCardEntry.card).isUpgrade() &&
            playedCardEntry.parentCard === adjusterSource &&
            playedCardEntry.parentCardInPlayId === adjusterSource.inPlayId
        );
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addConstantAbility({
            title: `The first upgrade you play on this unit each round costs ${TextHelper.resource(1)} less.`,
            ongoingEffect: AbilityHelper.ongoingEffects.decreaseCost({
                amount: 1,
                match: (card, adjusterSource) => card.isUpgrade() && this.isFirstUpgradePlayedOnThisCopy(card, adjusterSource, cardStates),
                attachTargetCondition: (attachTarget, _, adjusterSource) => attachTarget === adjusterSource,
                limit: AbilityHelper.limit.perRound(1),
            }),
        });
    }
}

import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import { WildcardCardType, ZoneName } from '../../../core/Constants';
import type { StateWatcherRegistrar } from '../../../core/stateWatcher/StateWatcherRegistrar';
import type { CardsDiscardedThisPhaseWatcher } from '../../../stateWatchers/CardsDiscardedThisPhaseWatcher';

export default class KylosTieSilencerRuthlesslyEfficient extends NonLeaderUnitCard {
    private cardsDiscardedThisPhaseWatcher: CardsDiscardedThisPhaseWatcher;

    protected override getImplementationId () {
        return {
            id: '3991112153',
            internalName: 'kylos-tie-silencer#ruthlessly-efficient'
        };
    }

    protected override setupStateWatchers(registrar: StateWatcherRegistrar, AbilityHelper: IAbilityHelper): void {
        this.cardsDiscardedThisPhaseWatcher = AbilityHelper.stateWatchers.cardsDiscardedThisPhase();
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addActionAbility({
            title: 'Play Kylo\'s TIE Silencer from your discard pile',
            // LKI migration, temporary: `context.source.mostRecentInPlayId` stays on the live card: it tells copies apart by hand, and the views have no in-play id.
            // D-40's flip compares references instead (long-term-project-docs/lki-migration-guide.md, "In-play ids compared by hand").
            // Final form, roughly: `entry.card === context.source`.
            condition: (context) => this.cardsDiscardedThisPhaseWatcher.getCurrentValue().some((entry) =>
                entry.discardedFromPlayer === context.player &&
                entry.card === context.source &&
                entry.discardedPlayId === context.source.mostRecentInPlayId &&
                [ZoneName.Hand, ZoneName.Deck].includes(entry.discardedFromZone)
            ),
            immediateEffect: AbilityHelper.immediateEffects.playCardFromOutOfPlay({ playAsType: WildcardCardType.Unit }),
            zoneFilter: ZoneName.Discard
        });
    }
}

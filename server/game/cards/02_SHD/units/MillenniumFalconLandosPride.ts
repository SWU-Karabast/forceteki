import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import { KeywordName, ZoneName } from '../../../core/Constants';
import { TextHelper } from '../../../core/utils/TextHelper';
import type { StateWatcherRegistrar } from '../../../core/stateWatcher/StateWatcherRegistrar';
import type { CardsPlayedThisPhaseWatcher } from '../../../stateWatchers/CardsPlayedThisPhaseWatcher';
import type { ICardStateGetter } from '../../../core/lki/CardStateGetter';

export default class MillenniumFalconLandosPride extends NonLeaderUnitCard {
    private cardsPlayedThisPhaseWatcher: CardsPlayedThisPhaseWatcher;

    protected override getImplementationId() {
        return {
            id: '5752414373',
            internalName: 'millennium-falcon#landos-pride',
        };
    }

    protected override setupStateWatchers(registrar: StateWatcherRegistrar, AbilityHelper: IAbilityHelper): void {
        this.cardsPlayedThisPhaseWatcher = AbilityHelper.stateWatchers.cardsPlayedThisPhase();
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addConstantAbility({
            title: `This unit gains ${TextHelper.Ambush} if it was played from hand`,
            // LKI migration, temporary: `context.source.inPlayId` stays on the live card: it tells copies apart by hand, and the views have no in-play id.
            // D-40's flip compares references instead (long-term-project-docs/lki-migration-guide.md, "In-play ids compared by hand").
            // Final form, roughly: `entry.card === context.source`.
            condition: (context) => cardStates.getCurrentProperties(context.source).isInPlay() && this.cardsPlayedThisPhaseWatcher.someCardPlayed((entry) => entry.card === context.source && entry.inPlayId === context.source.inPlayId && entry.originalZone === ZoneName.Hand),
            ongoingEffect: AbilityHelper.ongoingEffects.gainKeyword(KeywordName.Ambush)
        });
    }
}

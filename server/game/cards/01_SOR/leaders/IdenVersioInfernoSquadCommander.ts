import type { IAbilityHelper } from '../../../AbilityHelper';
import type { ILeaderUnitAbilityRegistrar, ILeaderUnitLeaderSideAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { LeaderUnitCard } from '../../../core/card/LeaderUnitCard';
import type { StateWatcherRegistrar } from '../../../core/stateWatcher/StateWatcherRegistrar';
import type { CardsDefeatedThisPhaseWatcher } from '../../../stateWatchers/CardsDefeatedThisPhaseWatcher';
import { EnumHelpers } from '../../../core/utils/EnumHelpers.js';

export default class IdenVersioInfernoSquadCommander extends LeaderUnitCard {
    private cardsDefeatedThisPhaseWatcher: CardsDefeatedThisPhaseWatcher;

    protected override getImplementationId() {
        return {
            id: '2048866729',
            internalName: 'iden-versio#inferno-squad-commander',
        };
    }

    protected override setupStateWatchers(registrar: StateWatcherRegistrar, AbilityHelper: IAbilityHelper): void {
        this.cardsDefeatedThisPhaseWatcher = AbilityHelper.stateWatchers.cardsDefeatedThisPhase();
    }

    protected override setupLeaderSideAbilities(registrar: ILeaderUnitLeaderSideAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addActionAbility({
            title: 'Heal 1 from base if an opponent\'s unit was defeated this phase',
            cost: AbilityHelper.costs.exhaustSelf(),
            immediateEffect: AbilityHelper.immediateEffects.conditional({
                condition: (context) => this.cardsDefeatedThisPhaseWatcher.someDefeatedUnitControlledByPlayer(context.player.opponent),
                onTrue: AbilityHelper.immediateEffects.heal((context) => {
                    return { amount: 1, target: context.player.base };
                }),
            })
        });
    }

    protected override setupLeaderUnitSideAbilities(registrar: ILeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addTriggeredAbility({
            title: 'When an opponent\'s unit is defeated, heal 1 from base',
            when: {
                // LKI migration, temporary: `event.lastKnownInformation.type` and `event.lastKnownInformation.controller` read the legacy last-known information, which the getter replaces.
                // Phase 4 reads them through the getter instead (long-term-project-docs/lki-migration-guide.md, "The legacy last-known information").
                // Final form, roughly: `cardStates.getLastKnownProperties(event.card).type` and `cardStates.getLastKnownProperties(event.card).controller`.
                onCardDefeated: (event, context) => EnumHelpers.isUnit(event.lastKnownInformation.type) && event.lastKnownInformation.controller !== context.player
            },
            immediateEffect: AbilityHelper.immediateEffects.heal((context) => {
                return { amount: 1, target: context.player.base };
            }),
        });
    }
}

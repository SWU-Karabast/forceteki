import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import { DefeatCardSystem } from '../../../gameSystems/DefeatCardSystem';
import { EnumHelpers } from '../../../core/utils/EnumHelpers';

export default class ArquitensAssaultCruiser extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: '1086021299',
            internalName: 'arquitens-assault-cruiser',
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addTriggeredAbility({
            title: 'Put the defeated unit into play as a resource under your control',
            when: {
                // LKI migration, temporary: `event.lastKnownInformation.type` reads the legacy last-known information, which the getter replaces.
                // Phase 4 reads it through the getter instead (long-term-project-docs/lki-migration-guide.md, "The legacy last-known information").
                // Final form, roughly: `cardStates.getLastKnownProperties(event.card).type`.
                onCardDefeated: (event, context) =>
                    event.isDefeatedByAttacker &&
                    EnumHelpers.isNonLeaderUnit(event.lastKnownInformation.type) &&
                    DefeatCardSystem.defeatSourceCard(event) === context.source
            },
            immediateEffect: AbilityHelper.immediateEffects.resourceCard((context) => ({ target: context.event.card }))
        });
    }
}

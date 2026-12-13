import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import { RelativePlayer } from '../../../core/Constants';
import type { IAbilityHelper } from '../../../AbilityHelper';
import { EnumHelpers } from '../../../core/utils/EnumHelpers.js';

export default class GideonHaskRuthlessLoyalist extends NonLeaderUnitCard {
    protected override getImplementationId () {
        return {
            id: '1664771721',
            internalName: 'gideon-hask#ruthless-loyalist'
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addTriggeredAbility({
            title: 'Give an Experience token to a friendly unit',
            when: {
                // LKI migration, temporary: `event.lastKnownInformation.type` and `event.lastKnownInformation.controller` read the legacy last-known information, which the getter replaces.
                // Phase 4 reads them through the getter instead (long-term-project-docs/lki-migration-guide.md, "The legacy last-known information").
                // Final form, roughly: `cardStates.getLastKnownProperties(event.card).type` and `cardStates.getLastKnownProperties(event.card).controller`.
                onCardDefeated: (event, context) => EnumHelpers.isUnit(event.lastKnownInformation.type) && event.lastKnownInformation.controller !== context.player
            },
            targetResolver: {
                controller: RelativePlayer.Self,
                immediateEffect: AbilityHelper.immediateEffects.giveExperience()
            }
        });
    }
}

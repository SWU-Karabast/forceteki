import { EventCard } from '../../../core/card/EventCard';
import type { IEventAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import {
    RelativePlayer,
    WildcardCardType,
    WildcardZoneName
} from '../../../core/Constants';
import type { IAbilityHelper } from '../../../AbilityHelper';

export default class Karabast extends EventCard {
    protected override getImplementationId () {
        return {
            id: '6515891401',
            internalName: 'karabast',
        };
    }

    public override setupCardAbilities(registrar: IEventAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.setEventAbility({
            title: 'A friendly unit deals damage equal to its damage plus one to an enemy unit.',
            targetResolvers: {
                friendlyUnit: {
                    controller: RelativePlayer.Self,
                    zoneFilter: WildcardZoneName.AnyArena,
                    cardTypeFilter: WildcardCardType.Unit
                },
                enemyUnit: {
                    dependsOn: 'friendlyUnit',
                    controller: RelativePlayer.Opponent,
                    zoneFilter: WildcardZoneName.AnyArena,
                    cardTypeFilter: WildcardCardType.Unit,
                    immediateEffect: AbilityHelper.immediateEffects.damage((context) => ({
                        // LKI migration, temporary: `context.targets.friendlyUnit.damage` stays on the live card: the codemod cannot tell that `context.targets.friendlyUnit` is a card.
                        // D-40 moves it onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
                        // Final form, roughly: `cardStates.getLastKnownProperties(context.targets.friendlyUnit).asDamageable().damage`.
                        amount: context.targets.friendlyUnit.damage + 1,
                        source: context.targets.friendlyUnit
                    })),
                }
            }
        });
    }
}

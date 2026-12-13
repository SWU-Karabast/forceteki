import type { IAbilityHelper } from '../../../AbilityHelper';
import { EventCard } from '../../../core/card/EventCard';
import type { IEventAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { RelativePlayer, WildcardCardType, WildcardZoneName } from '../../../core/Constants';

export default class StrikeTrue extends EventCard {
    protected override getImplementationId () {
        return {
            id: '1349057156',
            internalName: 'strike-true',
        };
    }

    public override setupCardAbilities(registrar: IEventAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.setEventAbility({
            title: 'A friendly unit deals damage equal to its power to an enemy unit',
            targetResolvers: {
                friendlyUnit: {
                    controller: RelativePlayer.Self,
                    zoneFilter: WildcardZoneName.AnyArena,
                    cardTypeFilter: WildcardCardType.Unit
                },
                damageTarget: {
                    dependsOn: 'friendlyUnit',
                    controller: RelativePlayer.Opponent,
                    zoneFilter: WildcardZoneName.AnyArena,
                    cardTypeFilter: WildcardCardType.Unit,
                    immediateEffect: AbilityHelper.immediateEffects.damage((context) => ({
                        // LKI migration, temporary: `context.targets.friendlyUnit.getPower()` stays on the live card: the codemod cannot tell that `context.targets.friendlyUnit` is a card.
                        // D-40 moves it onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
                        // Final form, roughly: `cardStates.getLastKnownProperties(context.targets.friendlyUnit).asUnit().asInPlay().power`.
                        amount: context.targets.friendlyUnit.getPower(),
                        source: context.targets.friendlyUnit
                    })),
                }
            }
        });
    }
}

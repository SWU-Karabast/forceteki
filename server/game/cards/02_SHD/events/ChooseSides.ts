import { EventCard } from '../../../core/card/EventCard';
import type { IEventAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import type { IAbilityHelper } from '../../../AbilityHelper';
import { RelativePlayer, WildcardCardType, WildcardZoneName } from '../../../core/Constants';

export default class ChooseSides extends EventCard {
    protected override getImplementationId() {
        return {
            id: '2346145249',
            internalName: 'choose-sides'
        };
    }

    public override setupCardAbilities(registrar: IEventAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.setEventAbility({
            title: 'Choose a friendly non-leader unit and an enemy non-leader unit. Exchange control of those units.',
            targetResolvers: {
                friendlyUnit: {
                    activePromptTitle: 'Choose a friendly non-leader unit',
                    controller: RelativePlayer.Self,
                    cardTypeFilter: WildcardCardType.NonLeaderUnit,
                    zoneFilter: WildcardZoneName.AnyArena,
                },
                enemyUnit: {
                    dependsOn: 'friendlyUnit',
                    activePromptTitle: 'Choose an enemy non-leader unit',
                    controller: RelativePlayer.Opponent,
                    cardTypeFilter: WildcardCardType.NonLeaderUnit,
                    zoneFilter: WildcardZoneName.AnyArena,
                    immediateEffect: AbilityHelper.immediateEffects.simultaneous([
                        AbilityHelper.immediateEffects.takeControlOfUnit((context) => ({
                            target: context.targets.friendlyUnit,
                            // LKI migration, temporary: `context.targets.friendlyUnit.controller` stays on the live card: the codemod cannot tell that `context.targets.friendlyUnit` is a card.
                            // D-40 moves it onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
                            // Final form, roughly: `cardStates.getLastKnownProperties(context.targets.friendlyUnit).controller`.
                            newController: context.targets.friendlyUnit.controller.opponent,
                        })),
                        AbilityHelper.immediateEffects.takeControlOfUnit((context) => ({
                            target: context.targets.enemyUnit,
                            // LKI migration, temporary: `context.targets.enemyUnit.controller` stays on the live card: the codemod cannot tell that `context.targets.enemyUnit` is a card.
                            // D-40 moves it onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
                            // Final form, roughly: `cardStates.getLastKnownProperties(context.targets.enemyUnit).controller`.
                            newController: context.targets.enemyUnit.controller.opponent,
                        })),
                    ])
                }
            }
        });
    }
}

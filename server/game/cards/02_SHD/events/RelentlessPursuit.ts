import type { IAbilityHelper } from '../../../AbilityHelper';
import { EventCard } from '../../../core/card/EventCard';
import type { IEventAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { RelativePlayer, Trait, WildcardCardType, WildcardZoneName } from '../../../core/Constants';

export default class RelentlessPursuit extends EventCard {
    protected override getImplementationId() {
        return {
            id: '5778949819',
            internalName: 'relentless-pursuit',
        };
    }

    public override setupCardAbilities(registrar: IEventAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.setEventAbility({
            // eslint-disable-next-line forceteki/no-raw-token-text -- "Bounty Hunter" is a trait reference, not the Bounty keyword
            title: 'Choose a friendly unit. It captures an enemy non-leader unit that costs the same as or less than it. If the friendly unit is a Bounty Hunter, give a Shield token to it.',
            targetResolvers: {
                friendlyUnit: {
                    controller: RelativePlayer.Self,
                    cardTypeFilter: WildcardCardType.Unit,
                    zoneFilter: WildcardZoneName.AnyArena,
                    immediateEffect: AbilityHelper.immediateEffects.conditional({
                        // LKI migration, temporary: `context.targets.friendlyUnit.hasSomeTrait()` stays on the live card: the codemod cannot tell that `context.targets.friendlyUnit` is a card.
                        // D-40 moves it onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
                        // Final form, roughly: `cardStates.getLastKnownProperties(context.targets.friendlyUnit).hasSomeTrait(Trait.BountyHunter)`.
                        condition: (context) => context.targets.friendlyUnit.hasSomeTrait(Trait.BountyHunter),
                        onTrue: AbilityHelper.immediateEffects.giveShield(),
                        onFalse: AbilityHelper.immediateEffects.noAction({ hasLegalTarget: true }),
                    })
                },
                captureUnit: {
                    dependsOn: 'friendlyUnit',
                    controller: RelativePlayer.Opponent,
                    zoneFilter: WildcardZoneName.AnyArena,
                    // LKI migration, temporary: `context.targets.friendlyUnit.cost` stays on the live card: the codemod cannot tell that `context.targets.friendlyUnit` is a card.
                    // D-40 moves it onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
                    // Final form, roughly: `cardStates.getLastKnownProperties(context.targets.friendlyUnit).asCosted().cost`.
                    cardCondition: (card, context) => card.isNonLeaderUnit() && card.cost <= context.targets.friendlyUnit.cost,
                    immediateEffect: AbilityHelper.immediateEffects.capture((context) => ({
                        captor: context.targets.friendlyUnit
                    }))
                }
            }
        });
    }
}

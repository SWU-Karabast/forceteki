import type { IAbilityHelper } from '../../../AbilityHelper';
import { EnumHelpers } from '../../../core/utils/EnumHelpers';
import { EventCard } from '../../../core/card/EventCard';
import type { IEventAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NamedAction, TargetMode, WildcardCardType } from '../../../core/Constants';
import { TextHelper } from '../../../core/utils/TextHelper';

export default class LookTheOtherWay extends EventCard {
    protected override getImplementationId() {
        return {
            id: '2750823386',
            internalName: 'look-the-other-way',
        };
    }

    public override setupCardAbilities(registrar: IEventAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.setEventAbility({
            title: `Exhaust a unit unless its controller pays ${TextHelper.resource(2)}`,
            targetResolvers: {
                targetUnit: {
                    cardTypeFilter: WildcardCardType.Unit
                },
                opponentsChoice: {
                    mode: TargetMode.SelectUnless,
                    dependsOn: 'targetUnit',
                    unlessEffect: {
                        effect: (context) => AbilityHelper.immediateEffects.payResources({
                            // LKI migration, temporary: `context.targets.targetUnit.controller` stays on the live card: the codemod cannot tell that `context.targets.targetUnit` is a card.
                            // D-40 moves it onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
                            // Final form, roughly: `cardStates.getLastKnownProperties(context.targets.targetUnit).controller`.
                            target: context.targets.targetUnit.controller,
                            amount: 2
                        }),
                        promptButtonText: NamedAction.Pay
                    },
                    defaultEffect: {
                        effect: (context) => AbilityHelper.immediateEffects.exhaust({
                            target: context.targets.targetUnit,
                        }),
                        promptButtonText: NamedAction.Exhaust
                    },
                    // LKI migration, temporary: `context.targets.targetUnit.controller` stays on the live card: the codemod cannot tell that `context.targets.targetUnit` is a card.
                    // D-40 moves it onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
                    // Final form, roughly: `cardStates.getLastKnownProperties(context.targets.targetUnit).controller`.
                    choosingPlayer: (context) => EnumHelpers.asRelativePlayer(context.player, context.targets.targetUnit.controller),
                    // LKI migration, temporary: `context.targets.targetUnit.title` stays on the live card: the codemod cannot tell that `context.targets.targetUnit` is a card.
                    // D-40 moves it onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
                    // Final form, roughly: `cardStates.getLastKnownProperties(context.targets.targetUnit).title`.
                    activePromptTitle: (context) => `[Exhaust] ${context.targets.targetUnit.title} or [Pay] ${TextHelper.resource(2)}`,
                    highlightCards: (context) => context.targets.targetUnit,
                }
            }
        });
    }
}

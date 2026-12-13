import { EventCard } from '../../../core/card/EventCard';
import type { IEventAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { RelativePlayer, Trait, WildcardCardType, WildcardZoneName } from '../../../core/Constants';
import type { IAbilityHelper } from '../../../AbilityHelper';
import { TextHelper } from '../../../core/utils/TextHelper';
import type { ICardStateGetter } from '../../../core/lki/CardStateGetter';

export default class MaximumFirePower extends EventCard {
    protected override getImplementationId () {
        return {
            id: '2758597010',
            internalName: 'maximum-firepower',
        };
    }

    public override setupCardAbilities(registrar: IEventAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.setEventAbility({
            title: `A friendly ${TextHelper.Trait.Imperial} unit deals damage equal to its power to a unit.`,
            targetResolvers: {
                firstImperial: {
                    controller: RelativePlayer.Self,
                    zoneFilter: WildcardZoneName.AnyArena,
                    cardTypeFilter: WildcardCardType.Unit,
                    cardCondition: (card) => card.hasSomeTrait(Trait.Imperial),
                },
                damageTarget: {
                    dependsOn: 'firstImperial',
                    zoneFilter: WildcardZoneName.AnyArena,
                    cardTypeFilter: WildcardCardType.Unit,
                    cardCondition: (_, context) => (context.player.hasSomeArenaUnit({ trait: Trait.Imperial })),
                    immediateEffect: AbilityHelper.immediateEffects.damage((context) => ({
                        // LKI migration, temporary: `context.targets.firstImperial.getPower()` stays on the live card: the codemod cannot tell that `context.targets.firstImperial` is a card.
                        // D-40 moves it onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
                        // Final form, roughly: `cardStates.getLastKnownProperties(context.targets.firstImperial).asUnit().asInPlay().power`.
                        amount: context.targets.firstImperial.getPower(),
                        source: context.targets.firstImperial,
                    })),
                }
            },
            then: (thenContext) => ({
                title: `Another friendly ${TextHelper.Trait.Imperial} unit deals damage equal to its power to the same unit.`,
                targetResolver: {
                    controller: RelativePlayer.Self,
                    zoneFilter: WildcardZoneName.AnyArena,
                    cardTypeFilter: WildcardCardType.Unit,
                    cardCondition: (card) => card.hasSomeTrait(Trait.Imperial) && card !== thenContext.targets.firstImperial,
                    immediateEffect: AbilityHelper.immediateEffects.damage((damageContext) => ({
                        target: thenContext.targets.damageTarget,
                        amount: cardStates.getLastKnownProperties(damageContext.target).asUnit().asInPlay().power,
                        source: damageContext.target,
                    })),
                }
            })
        });
    }
}

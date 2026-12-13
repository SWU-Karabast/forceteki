import type { IAbilityHelper } from '../../../AbilityHelper';
import { EventCard } from '../../../core/card/EventCard';
import type { IEventAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { CardType, RelativePlayer, WildcardCardType, WildcardRelativePlayer, WildcardZoneName, ZoneName } from '../../../core/Constants';

export default class Command extends EventCard {
    protected override getImplementationId() {
        return {
            id: '0073206444',
            internalName: 'command',
        };
    }

    public override setupCardAbilities(registrar: IEventAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.setEventAbility({
            // eslint-disable-next-line forceteki/no-raw-token-text -- card name, not an aspect reference
            title: 'Command modal ability:',
            immediateEffect: AbilityHelper.immediateEffects.chooseModalEffects({
                amountOfChoices: 2,
                choices: (context) => ({
                    ['Give 2 Experience tokens to a unit.']: AbilityHelper.immediateEffects.selectCard({
                        activePromptTitle: 'Give 2 Experience tokens to a unit',
                        controller: WildcardRelativePlayer.Any,
                        cardTypeFilter: WildcardCardType.Unit,
                        zoneFilter: WildcardZoneName.AnyArena,
                        immediateEffect: AbilityHelper.immediateEffects.giveExperience({
                            amount: 2
                        })
                    }),
                    ['A friendly unit deals damage equal to its power to a non-unique enemy unit.']: AbilityHelper.immediateEffects.selectCard({
                        activePromptTitle: 'Choose a friendly unit to deal damage equal to its power to a non-unique enemy unit',
                        controller: RelativePlayer.Self,
                        cardTypeFilter: WildcardCardType.Unit,
                        zoneFilter: WildcardZoneName.AnyArena,
                        name: 'friendlyUnit',
                        immediateEffect: AbilityHelper.immediateEffects.selectCard({
                            // LKI migration, temporary: `context.targets.friendlyUnit?.getPower()` stays on the live card: the codemod cannot tell that `context.targets.friendlyUnit` is a card.
                            // D-40 moves it onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
                            // Final form, roughly: `cardStates.getLastKnownProperties(context.targets.friendlyUnit).asUnit().asInPlay().power`, after a test that `context.targets.friendlyUnit` is there.
                            activePromptTitle: (context) => `Deal ${context.targets.friendlyUnit?.getPower()} damage to a non-unique enemy unit`,
                            controller: RelativePlayer.Opponent,
                            cardTypeFilter: WildcardCardType.Unit,
                            zoneFilter: WildcardZoneName.AnyArena,
                            cardCondition: (card) => !card.unique,
                            name: 'enemyUnit',
                            immediateEffect: AbilityHelper.immediateEffects.damage((context) => ({
                                // LKI migration, temporary: `context.targets.friendlyUnit?.getPower()` stays on the live card: the codemod cannot tell that `context.targets.friendlyUnit` is a card.
                                // D-40 moves it onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
                                // Final form, roughly: `cardStates.getLastKnownProperties(context.targets.friendlyUnit).asUnit().asInPlay().power`, after a test that `context.targets.friendlyUnit` is there.
                                amount: context.targets.friendlyUnit?.getPower(),
                                target: context.targets.enemyUnit
                            }))
                        })
                    }),
                    ['Put this event into play as a resource.']: AbilityHelper.immediateEffects.resourceCard({
                        target: context.source
                    }),
                    ['Return a unit from your discard pile to your hand.']: AbilityHelper.immediateEffects.selectCard({
                        activePromptTitle: 'Return a unit from your discard pile to your hand',
                        controller: RelativePlayer.Self,
                        cardTypeFilter: CardType.BasicUnit,
                        zoneFilter: ZoneName.Discard,
                        immediateEffect: AbilityHelper.immediateEffects.returnToHand()
                    }),
                })
            })
        });
    }
}


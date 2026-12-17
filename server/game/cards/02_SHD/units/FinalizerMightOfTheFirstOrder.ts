import type { IAbilityHelper } from '../../../AbilityHelper';
import { Contract } from '../../../core/utils/Contract';
import { EnumHelpers } from '../../../core/utils/EnumHelpers';
import type { Card } from '../../../core/card/Card';
import type { AbilityContext } from '../../../core/ability/AbilityContext';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import type { ZoneName } from '../../../core/Constants';
import { EventName, RelativePlayer, TargetMode, WildcardCardType, WildcardZoneName } from '../../../core/Constants';

export default class FinalizerMightOfTheFirstOrder extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: '9752523457',
            internalName: 'finalizer#might-of-the-first-order',
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addWhenPlayedAbility({
            title: 'Choose any number of friendly units',
            targetResolver: {
                activePromptTitle: 'Choose friendly units that will capture enemy units in the same arena',
                mode: TargetMode.UpToVariable,
                cardTypeFilter: WildcardCardType.Unit,
                zoneFilter: WildcardZoneName.AnyArena,
                controller: RelativePlayer.Self,
                canChooseNoCards: true,
                numCardsFunc: (context) => Math.min(
                    context.player.getArenaUnits().length,
                    this.countOpponentNonLeaderUnitsInPlay(context, WildcardZoneName.AnyArena)
                ),
                multiSelectCardCondition: (card, selectedCards, context) => this.countOpponentNonLeaderUnitsInPlay(context, card.zoneName) > this.countSelectedCardsInZone(selectedCards, card.zoneName),
            },
            then: (chosenUnitsContext) => ({
                title: 'Each of those units captures an enemy non-leader unit in the same arena',
                immediateEffect: AbilityHelper.immediateEffects.simultaneous(
                    chosenUnitsContext.target?.map((target) =>
                        AbilityHelper.immediateEffects.selectCard({
                            // LKI migration, temporary: `target.title` stays on the live card: the codemod cannot tell that `target` is a card.
                            // D-40 moves it onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
                            // Final form, roughly: `cardStates.getLastKnownProperties(target).title`.
                            activePromptTitle: `Choose a unit to capture with ${target.title}`,
                            player: RelativePlayer.Self,
                            cardTypeFilter: WildcardCardType.NonLeaderUnit,
                            // LKI migration, temporary: `target.zoneName` stays on the live card: the codemod cannot tell that `target` is a card.
                            // D-40 moves it onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
                            // Final form, roughly: `cardStates.getCurrentProperties(target).zoneName`.
                            zoneFilter: target.zoneName,
                            controller: RelativePlayer.Opponent,
                            cardCondition: (card, context) => !this.capturedCardsFromContext(context).has(card),
                            immediateEffect: AbilityHelper.immediateEffects.capture({ captor: target })
                        })
                    )
                )
            })
        });
    }

    private countOpponentNonLeaderUnitsInPlay(context: AbilityContext, zoneName: ZoneName | WildcardZoneName.AnyArena): number {
        Contract.assertTrue(EnumHelpers.isArena(zoneName), `Zone ${zoneName} must be an arena`);
        return context.player.opponent.getArenaUnits({
            arena: zoneName,
            condition: (card) => card.isNonLeaderUnit()
        }).length;
    }

    private countSelectedCardsInZone(selectedCards: Card[], zoneName: ZoneName): number {
        return selectedCards.filter((selectedCard) => selectedCard.zoneName === zoneName).length;
    }

    private capturedCardsFromContext(context: AbilityContext): Set<Card> {
        return new Set(context.events.filter((event) => event.name === EventName.OnCardCaptured).map((event) => event.card));
    }
}

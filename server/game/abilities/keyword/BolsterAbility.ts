import type { AbilityContext } from '../../core/ability/AbilityContext';
import { KeywordWithNumericValue } from '../../core/ability/KeywordInstance';
import { TriggeredAbilityBase } from '../../core/ability/TriggeredAbility';
import type { Card } from '../../core/card/Card';
import { EventName, KeywordName, WildcardZoneName } from '../../core/Constants';
import type { Game } from '../../core/Game';
import { registerState } from '../../core/GameObjectUtils';
import { Contract } from '../../core/utils/Contract';
import { TextHelper } from '../../core/utils/TextHelper';
import * as GameSystemLibrary from '../../gameSystems/GameSystemLibrary';
import type { ITriggeredAbilityProps } from '../../Interfaces';

/**
 * Bolster N: "When a friendly unit enters play, you may defeat this unit to give N Experience tokens to that unit."
 *
 * Registered while the unit is in play (see `registerWhileInPlayKeywordAbilityEffects` in UnitProperties), and
 * re-registered whenever the unit gains or loses a keyword so that a unit gaining Bolster starts listening.
 *
 * N is evaluated just in time rather than when the ability is registered: the prompt shows the unit's current
 * Bolster total, and the Experience given is the total the unit had as it was defeated (read from its last known
 * information, since by then it has left play and lost any gained instances of Bolster). Wherever a total is not
 * available, a fallback amount is used instead, which is also what the ability's static title shows: the unit's
 * printed Bolster value, or for a unit that only gained Bolster, its total when the ability was registered.
 *
 * Rulings applied here (not yet in the Comprehensive Rules, so revisit when Bolster is added):
 * - The unit's own entry into play does not trigger its Bolster (it would give Experience to a unit that has just left play).
 * - Defeating this unit comes first: the ability is not offered if the unit cannot be defeated, and the unit can still
 *   be defeated if the entering unit has left play before Bolster resolves (no Experience is given in that case).
 */
@registerState()
export class BolsterAbility extends TriggeredAbilityBase {
    public readonly keyword: KeywordName = KeywordName.Bolster;

    public static buildBolsterAbilityProperties<TSource extends Card = Card>(card: Card): ITriggeredAbilityProps<TSource> {
        const fallbackAmount = BolsterAbility.fallbackBolsterAmount(card);

        return {
            title: TextHelper.Bolster(fallbackAmount),
            contextTitle: (context) => {
                const amount = BolsterAbility.currentBolsterTotal(context, fallbackAmount);
                return `${TextHelper.Bolster(amount)}: Defeat ${context.source.title} to give ${amount} Experience tokens to ${context.event.card.title}`;
            },
            optional: true,
            when: {
                onUnitEntersPlay: (event, context) =>
                    event.card !== context.source &&
                    event.card.controller === context.player &&
                    context.source.hasSomeKeyword(KeywordName.Bolster)
            },
            zoneFilter: WildcardZoneName.AnyArena,
            immediateEffect: GameSystemLibrary.defeat((context) => ({ target: context.source })),
            ifYouDo: (ifYouDoContext) => {
                const amount = BolsterAbility.bolsterTotalAsDefeated(ifYouDoContext, fallbackAmount);
                return {
                    title: `Give ${amount} Experience tokens to ${ifYouDoContext.event.card.title}`,
                    immediateEffect: GameSystemLibrary.giveExperience({
                        amount,
                        target: ifYouDoContext.event.card
                    })
                };
            }
        };
    }

    /**
     * The amount used when no Bolster total is available: the sum of the card's printed Bolster values, or if it has
     * no printed Bolster (it only gained it), its Bolster total now, as the ability is being registered.
     */
    private static fallbackBolsterAmount(card: Card): number {
        let printedTotal: number | null = null;

        for (const keyword of card.printedKeywords.filter((keyword) => keyword.name === KeywordName.Bolster)) {
            Contract.assertTrue(keyword instanceof KeywordWithNumericValue);
            printedTotal = (printedTotal ?? 0) + keyword.value;
        }

        if (printedTotal != null) {
            return printedTotal;
        }

        return (card.isUnit() ? card.getNumericKeywordTotal(KeywordName.Bolster) : null) ?? 0;
    }

    /** The Bolster total of the ability's source as it is now, or the fallback amount if it has none. */
    private static currentBolsterTotal(context: AbilityContext, fallbackAmount: number): number {
        const currentTotal = context.source.isUnit() ? context.source.getNumericKeywordTotal(KeywordName.Bolster) : null;
        return currentTotal ?? fallbackAmount;
    }

    /**
     * The Bolster total of the ability's source as it was defeated by this ability. Before the defeat has happened
     * (the "if you do" step is also built to check whether it could change the game state), that is its current total.
     */
    private static bolsterTotalAsDefeated(ifYouDoContext: AbilityContext, fallbackAmount: number): number {
        const defeatEvent = ifYouDoContext.events.find((event) =>
            event.name === EventName.OnCardDefeated && event.card === ifYouDoContext.source && event.cardRef != null
        );

        if (defeatEvent == null) {
            return BolsterAbility.currentBolsterTotal(ifYouDoContext, fallbackAmount);
        }

        return ifYouDoContext.game.cardStates
            .getLastKnownProperties(defeatEvent.cardRef)
            .getNumericKeywordTotal(KeywordName.Bolster) ?? fallbackAmount;
    }

    public constructor(game: Game, card: Card) {
        Contract.assertTrue(card.isUnit());

        super(game, card, BolsterAbility.buildBolsterAbilityProperties(card));
    }
}

import { TriggeredAbilityBase } from '../../core/ability/TriggeredAbility';
import type { Card } from '../../core/card/Card';
import { KeywordName, WildcardZoneName } from '../../core/Constants';
import type { Game } from '../../core/Game';
import { registerState } from '../../core/GameObjectUtils';
import { Contract } from '../../core/utils/Contract';
import { Helpers } from '../../core/utils/Helpers';
import { TextHelper } from '../../core/utils/TextHelper';
import * as GameSystemLibrary from '../../gameSystems/GameSystemLibrary';
import type { ITriggeredAbilityProps } from '../../Interfaces';

/**
 * Bolster N: "When a friendly unit enters play, you may defeat this unit to give N Experience tokens to that unit."
 *
 * Registered just in time when a friendly unit enters play (see `checkRegisterWhenUnitEntersPlayKeywordAbilities` in UnitProperties).
 *
 * N is read at registration, when the friendly unit enters play, and is used as-is when the trigger resolves. A trigger
 * resolved earlier in the same window that changes or blanks this unit's Bolster would therefore leave N stale (Restore
 * works the same way). No card can grant or remove Bolster yet; whoever adds one should read N at resolution instead.
 */
@registerState()
export class BolsterAbility extends TriggeredAbilityBase {
    public readonly keyword: KeywordName = KeywordName.Bolster;

    public static buildBolsterAbilityProperties<TSource extends Card = Card>(bolsterAmount: number): ITriggeredAbilityProps<TSource> {
        const experienceTokens = Helpers.pluralize(bolsterAmount, 'an Experience token', 'Experience tokens');

        return {
            title: TextHelper.Bolster(bolsterAmount),
            contextTitle: (context) =>
                `${TextHelper.Bolster(bolsterAmount)}: Defeat ${context.source.title} to give ${experienceTokens} to ${context.event.card.title}`,
            optional: true,
            // each trigger names a different entering unit, and using one defeats its source and so ends the others
            disableTriggerGrouping: true,
            when: {
                onUnitEntersPlay: (event, context) => event.card !== context.source && event.card.controller === context.player
            },
            zoneFilter: WildcardZoneName.AnyArena,
            immediateEffect: GameSystemLibrary.defeat((context) => ({ target: context.source })),
            ifYouDo: (ifYouDoContext) => ({
                title: `Give ${experienceTokens} to ${ifYouDoContext.event.card.title}`,
                immediateEffect: GameSystemLibrary.giveExperience({
                    amount: bolsterAmount,
                    target: ifYouDoContext.event.card
                })
            })
        };
    }

    public constructor(game: Game, card: Card, bolsterAmount: number) {
        Contract.assertTrue(card.isUnit());
        Contract.assertNonNegative(bolsterAmount);

        super(game, card, BolsterAbility.buildBolsterAbilityProperties(bolsterAmount));
    }
}

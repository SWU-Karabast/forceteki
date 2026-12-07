import { TriggeredAbilityBase } from '../../core/ability/TriggeredAbility';
import type { Card } from '../../core/card/Card';
import { KeywordName, WildcardZoneName } from '../../core/Constants';
import type { Game } from '../../core/Game';
import { registerState } from '../../core/GameObjectUtils';
import { Contract } from '../../core/utils/Contract';
import { TextHelper } from '../../core/utils/TextHelper';
import * as GameSystemLibrary from '../../gameSystems/GameSystemLibrary';
import type { ITriggeredAbilityProps } from '../../Interfaces';

/**
 * Bolster N: "When a friendly unit enters play, you may defeat this unit to give N Experience tokens to that unit."
 *
 * Registered just in time when a friendly unit enters play (see `checkRegisterWhenUnitEntersPlayKeywordAbilities` in UnitProperties).
 */
@registerState()
export class BolsterAbility extends TriggeredAbilityBase {
    public readonly keyword: KeywordName = KeywordName.Bolster;

    public static buildBolsterAbilityProperties<TSource extends Card = Card>(bolsterAmount: number): ITriggeredAbilityProps<TSource> {
        return {
            title: TextHelper.Bolster(bolsterAmount),
            contextTitle: (context) =>
                `${TextHelper.Bolster(bolsterAmount)}: Defeat ${context.source.title} to give ${bolsterAmount} Experience tokens to ${context.event.card.title}`,
            optional: true,
            when: {
                onUnitEntersPlay: (event, context) => event.card !== context.source && event.card.controller === context.player
            },
            zoneFilter: WildcardZoneName.AnyArena,
            immediateEffect: GameSystemLibrary.defeat((context) => ({ target: context.source })),
            ifYouDo: (ifYouDoContext) => ({
                title: `Give ${bolsterAmount} Experience tokens to ${ifYouDoContext.event.card.title}`,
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

import { TriggeredAbilityBase } from '../../core/ability/TriggeredAbility';
import type { Card } from '../../core/card/Card';
import { KeywordName, PlayType, WildcardCardType, ZoneName } from '../../core/Constants';
import type { Game } from '../../core/Game';
import { Contract } from '../../core/utils/Contract';
import { TextHelper } from '../../core/utils/TextHelper';
import { PlayCardSystem } from '../../gameSystems/PlayCardSystem';
import { ResourceCardSystem } from '../../gameSystems/ResourceCardSystem';
import type { ITriggeredAbilityProps } from '../../Interfaces';
import { getPlotDeployingPlayer } from './PlotReveal';

import { registerState } from '../../core/GameObjectUtils';

/**
 * A card's Plot keyword: when its controller deploys a leader, they may play it from their resources. Only the cards
 * they reveal as the leader deploys keep this trigger (see `queuePlotRevealSteps`).
 */
@registerState()
export class PlotAbility extends TriggeredAbilityBase {
    public readonly keyword: KeywordName = KeywordName.Plot;

    public static buildPlotAbilityProperties<TSource extends Card = Card>(cardTitle: string): ITriggeredAbilityProps<TSource> {
        return {
            title: `Play ${cardTitle} using ${TextHelper.Plot}`,
            optional: true,
            when: {
                onLeaderDeployed: (event, context) => getPlotDeployingPlayer(event) === context.source.controller && context.source.zoneName === ZoneName.Resource // TODO See if we can remove this zone check once we update Plot registration
            },
            zoneFilter: ZoneName.Resource,
            immediateEffect: new PlayCardSystem((context) => ({
                playType: PlayType.Plot,
                playAsType: WildcardCardType.Any,
                target: context.source
            })),
            ifYouDo: {
                title: 'Resource the top card of your deck',
                immediateEffect: new ResourceCardSystem((context) => ({
                    target: context.player.getTopCardOfDeck()
                }))
            }
        };
    }

    /**
     * @param generalProperties the card's name and this ability's identifier on it
     */
    public constructor(game: Game, card: Card, generalProperties: { cardName: string; abilityIdentifier: string }) {
        Contract.assertTrue(card.isPlayable());
        Contract.assertFalse(card.isLeader()); // Leaders can't have Plot

        super(game, card, { ...generalProperties, ...PlotAbility.buildPlotAbilityProperties(card.title) });
    }

    public override isPlotAbility(): this is PlotAbility {
        return true;
    }
}

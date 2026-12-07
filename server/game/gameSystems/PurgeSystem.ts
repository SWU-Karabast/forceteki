import type { AbilityContext } from '../core/ability/AbilityContext';
import type { Card } from '../core/card/Card';
import { ChatHelpers } from '../core/chat/ChatHelpers';
import { EventName, GameStateChangeRequired, ZoneName } from '../core/Constants';
import type { ICardTargetSystemProperties } from '../core/gameSystem/CardTargetSystem';
import { CardTargetSystem } from '../core/gameSystem/CardTargetSystem';
import { Helpers } from '../core/utils/Helpers';

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface IPurgeProperties extends ICardTargetSystemProperties {}

/**
 * Purges a card: removes it from the game by moving it to its owner's outside-the-game zone, where it stays
 * for the rest of the game (unlike tokens, which the end-of-round cleanup deletes from that zone).
 *
 * Only cards out of play can be purged for now. Purging a card in play (a token included) also needs the
 * leaves-play handling in {@link CardTargetSystem.leavesPlayEventHandler}; add it with the first card that
 * purges something in play, so that it can be tested.
 */
export class PurgeSystem<TContext extends AbilityContext = AbilityContext> extends CardTargetSystem<TContext, IPurgeProperties> {
    private static readonly purgeableZones: ReadonlySet<ZoneName> = new Set([ZoneName.Discard, ZoneName.Hand, ZoneName.Deck]);

    public override readonly name = 'purge';
    public override readonly eventName = EventName.OnCardPurged;
    public override readonly costDescription = 'purging {0}';
    public override readonly effectDescription = 'purge {0}';

    public eventHandler(event): void {
        event.card.moveTo(ZoneName.OutsideTheGame);
    }

    public override getEffectMessage(context: TContext, additionalProperties?: Partial<IPurgeProperties>): [string, any[]] {
        const { target } = this.generatePropertiesFromContext(context, additionalProperties);
        const targets = Helpers.asArray(target) as Card[];
        if (targets.length === 0) {
            return super.getEffectMessage(context, additionalProperties);
        }

        return ['purge {0}{1}', [this.getTargetMessage(targets, context), ChatHelpers.getTargetLocationMessage(targets, context)]];
    }

    public override canAffectInternal(card: Card, context: TContext, additionalProperties: Partial<IPurgeProperties> = {}, mustChangeGameState = GameStateChangeRequired.None): boolean {
        if (!PurgeSystem.purgeableZones.has(card.zoneName)) {
            return false;
        }

        return super.canAffectInternal(card, context, additionalProperties, mustChangeGameState);
    }

    protected override addPropertiesToEvent(event, card: Card, context: TContext, additionalProperties: Partial<IPurgeProperties> = {}): void {
        super.addPropertiesToEvent(event, card, context, additionalProperties);
        event.purgedFromZone = card.zoneName;
    }
}

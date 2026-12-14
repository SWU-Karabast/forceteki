import type { AbilityLimit } from '../../ability/AbilityLimit';
import type { Card } from '../../card/Card';
import { registerStateBase, stateRefMap } from '../../GameObjectUtils';
import { CardRef } from '../../lki/CardRef';
import { OngoingEffectValueWrapperBase } from './OngoingEffectValueWrapper';

/**
 * Base for effects that give a card abilities defined somewhere else: an upgrade's "attached unit gains ..." or a
 * unit copying another unit's abilities.
 *
 * The limit in the granted ability's properties ("Use this ability only once each round") is built once, when the
 * source card's abilities are set up, so it is used only as a template. Each card that receives the ability gets its
 * own clone, because a granted ability is that card's own ability while it has it. The clones live as long as this
 * effect does: moving an upgrade to another unit keeps the effect, so a unit it comes back to still finds its use
 * spent, while an upgrade that leaves play and is played again creates a new effect with unused limits.
 */
@registerStateBase()
export abstract class GrantedAbilityEffectBase<TValue> extends OngoingEffectValueWrapperBase<TValue> {
    @stateRefMap() private accessor _limitByRecipient = new Map<string, AbilityLimit>();

    /**
     * Returns the properties to give `recipient`, with the template limit replaced by that recipient's own limit.
     *
     * @param abilityKey Distinguishes several granted abilities with limits that one effect gives the same card
     */
    protected withRecipientLimit<TProperties extends object>(properties: TProperties, recipient: Card, abilityKey = ''): TProperties {
        const template = 'limit' in properties ? properties.limit as AbilityLimit | undefined : undefined;
        if (!template) {
            return properties;
        }

        const key = `${CardRef.buildKey(recipient, recipient.identityId)}:${abilityKey}`;
        let limit = this._limitByRecipient.get(key);
        if (!limit) {
            limit = template.clone();
            this._limitByRecipient.set(key, limit);
        }

        return { ...properties, limit };
    }

    /** Stops the limits listening for the end of the round or phase once the effect will not apply again */
    public override onRemovedFromEngine(): void {
        for (const limit of this._limitByRecipient.values()) {
            limit.unregisterEvents();
        }
    }
}

import type { AbilityContext } from '../../ability/AbilityContext';
import { OngoingEffectValueWrapperBase } from './OngoingEffectValueWrapper';
import type { FormatMessage } from '../../chat/GameChat';
import type { EffectName } from '../../Constants';
import { AbilityRestriction } from '../../Constants';
import type { Card } from '../../card/Card';
import type { Game } from '../../Game';
import { Contract } from '../../utils/Contract';
import { Helpers } from '../../utils/Helpers';

import { registerState } from '../../GameObjectUtils';

export interface RestrictionProperties {
    type: AbilityRestriction | EffectName;
    // LKI migration, temporary: source, the restricting effect's card, is the live Card: it converts with
    // context.source.
    // D-40's flip makes it a reference, bound at each call (long-term-project-docs/lki-migration-guide.md, "Coming next").
    // Final form, roughly: `restrictedActionCondition?: (context: AbilityContext, source: ICardReference) => boolean;`, called with `exposeCard(cardOf(this.context.source))`.
    restrictedActionCondition?: (context: AbilityContext, source: Card) => boolean;
}

@registerState()
export class Restriction extends OngoingEffectValueWrapperBase<Restriction> {
    public readonly type: AbilityRestriction | EffectName;
    public restrictedActionCondition?: (context: AbilityContext, source: Card) => boolean;

    private static restrictionDescription?(type: AbilityRestriction | EffectName): FormatMessage {
        if (type === AbilityRestriction.Attack) {
            return { format: 'attacking', args: [] };
        } else if (type === AbilityRestriction.Ready) {
            return { format: 'readying', args: [] };
        } else if (type === AbilityRestriction.BeHealed) {
            return { format: 'being healed', args: [] };
        } else if (type === AbilityRestriction.BeAttacked) {
            return { format: 'being attacked', args: [] };
        } else if (type === AbilityRestriction.DoesNotReadyDuringRegroup) {
            return { format: 'readying during the regroup phase', args: [] };
        }

        return undefined;
    }

    public constructor(game: Game, properties: (AbilityRestriction | EffectName) | RestrictionProperties) {
        const effectDescription = Restriction.restrictionDescription(typeof properties === 'string' ? properties : properties.type);

        super(game, null, effectDescription);

        if (typeof properties === 'string') {
            this.type = properties;
        } else {
            this.type = properties.type;
            this.restrictedActionCondition = properties.restrictedActionCondition;
        }
    }

    public override getValue() {
        return this;
    }

    public isMatch(type: (AbilityRestriction | EffectName) | (AbilityRestriction | EffectName)[], context: AbilityContext) {
        const types = Helpers.asArray(type);
        return (!this.type || types.includes(this.type)) && this.checkCondition(context);
    }

    public checkCondition(context: AbilityContext) {
        return this.checkRestriction(this.restrictedActionCondition, context);
    }

    public checkRestriction(restrictedActionCondition: ((context: AbilityContext, source: Card) => boolean) | undefined, context: AbilityContext) {
        if (!restrictedActionCondition) {
            return true;
        }

        // TODO: there are some flows that get us here which pass in a null context through GameObject.hasRestriction(),
        // so we need better typing to enforce that we can't hit this in cases where this is a restrictedActionCondition
        Contract.assertNotNullLike(context, `Attempted checking a restrictedActionCondition on a restriction of type '${this.type}' without an AbilityContext.`);

        return restrictedActionCondition(context, this.context.source);
    }
}

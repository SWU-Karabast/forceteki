import type { Card } from '../core/card/Card';
import { AbilityResolver } from '../core/gameSteps/AbilityResolver';
import { CardTargetSystem } from '../core/gameSystem/CardTargetSystem';
import { InitiateAttackAction } from '../actions/InitiateAttackAction';
import type { AbilityContext } from '../core/ability/AbilityContext';
import { Contract } from '../core/utils/Contract';
import type { IAttackProperties } from './AttackStepsSystem';
import { AttackStepsSystem } from './AttackStepsSystem';
import { MetaEventName } from '../core/Constants';
import type { IUnitCard } from '../core/card/propertyMixins/UnitProperties';

export interface IInitiateAttackProperties<TContext extends AbilityContext = AbilityContext> extends IAttackProperties {
    ignoredRequirements?: string[];

    /**
     * Leaves out the ability's own card, `context.source`, as "attack with another unit" asks; for an ability a card
     * gains, the card that gained it. Checked before {@link attackerCondition}.
     */
    excludeSource?: boolean;
    attackerCondition?: (card: Card, context: TContext) => boolean;
    isAmbush?: boolean;
    allowExhaustedAttacker?: boolean;

    /** By default, the system will inherit the `optional` property from the activating ability. Use this to override the behavior. */
    optional?: boolean;

    /**
     * Overrides the prompt title shown to the player when selecting the attack target. Useful for modified
     * attack actions that want to communicate context (e.g. gained abilities) at the picker step.
     */
    activePromptTitle?: string;
}

/**
 * This system is a helper for initiating attacks from abilities (see {@link GameSystemLibrary.attack}).
 * The `target` property is the unit that will be attacking. The system resolves the {@link InitiateAttackAction}
 * ability for the passed unit, which will trigger resolution of the attack target.
 */
export class InitiateAttackSystem<TContext extends AbilityContext = AbilityContext> extends CardTargetSystem<TContext, IInitiateAttackProperties<TContext>> {
    public override readonly name = 'initiateUnitAttack';
    public override readonly eventName = MetaEventName.InitiateAttack;
    public override readonly effectDescription = 'initiate an attack with {0}';
    protected override readonly defaultProperties: IInitiateAttackProperties = {
        ignoredRequirements: [],
        excludeSource: false,
        attackerCondition: () => true,
        isAmbush: false,
        allowExhaustedAttacker: false
    };

    public eventHandler(event): void {
        const context = event.context as AbilityContext;
        const player = event.player;
        const newContext = (event.attackAbility as InitiateAttackAction).createContext(player);

        // CR 6.3.1.1: Abilities granted to the attacker by a modified "Attack With a Unit" action are active at
        // "Declare Intent" — before target selection. Apply unconditional attacker lasting effects now so they're
        // visible to target legality checks inside AttackStepsSystem.canAffectInternal.
        AttackStepsSystem.queueEarlyAttackerLastingEffects(newContext, newContext.source, event.attackerLastingEffects);

        context.game.queueStep(new AbilityResolver(event.context.game, newContext, event.optional));
        context.game.queueSimpleStep(() => {
            // If the attack was passed or cancelled, no AttackFlow ran to clean up the early "for this attack" effects
            if (newContext.activeAttackId === undefined && context.game.currentAttack == null) {
                context.game.ongoingEffectEngine.unregisterOnAttackEffects();
            }
        }, 'clean up early attacker lasting effects if no attack was declared');
        context.game.queueSimpleStep(() => {
            if (context.activeAttackId !== undefined) {
                return;
            }
            context.activeAttackId = newContext.activeAttackId;
        }, 'copy active attack id to parent context');
    }

    protected override addPropertiesToEvent(event, attacker: IUnitCard, context: TContext, additionalProperties: Partial<IInitiateAttackProperties<TContext>> = {}): void {
        const properties = this.generatePropertiesFromContext(context, additionalProperties);
        Contract.assertTrue(attacker.isUnit());

        super.addPropertiesToEvent(event, attacker, context, additionalProperties);

        event.attackAbility = this.generateAttackAbilityNoTarget(attacker, properties, context.source);
        event.optional = properties.optional ?? context.ability.optional;
        event.attackerLastingEffects = properties.attackerLastingEffects;
    }

    public override canAffectInternal(card: Card, context: TContext, additionalProperties: Partial<IInitiateAttackProperties<TContext>> = {}): boolean {
        const properties = this.generatePropertiesFromContext(context, additionalProperties);
        if (
            !card.isUnit() ||
            !super.canAffectInternal(card, context) ||
            (properties.excludeSource && card === context.source) ||
            !properties.attackerCondition(card, context)
        ) {
            return false;
        }

        const attackAbility = this.generateAttackAbilityNoTarget(card, properties, context.source);
        const newContext = attackAbility.createContext(context.player);

        return !attackAbility.meetsRequirements(newContext, properties.ignoredRequirements) &&
          attackAbility.hasSomeLegalTarget(newContext);
    }

    /**
     * Generate an attack ability for the specified card.
     * Uses the passed properties but strips out the `target` property to avoid overriding it in the attack.
     */
    private generateAttackAbilityNoTarget(card: IUnitCard, properties: IAttackProperties, initiateAttackSource: Card) {
        const { target, ...propertiesNoTarget } = properties;
        return card.game.gameObjectManager.createWithoutRefsUnsafe(() => new InitiateAttackAction(card.game, card, propertiesNoTarget, initiateAttackSource));
    }
}

import type { AbilityContext } from '../core/ability/AbilityContext';
import type { Card } from '../core/card/Card';
import type { GameStateChangeRequired, Trait } from '../core/Constants';
import { EventName, RelativePlayer, TargetMode, ZoneName } from '../core/Constants';
import type { GameEvent } from '../core/event/GameEvent';
import type { IPlayerTargetSystemProperties } from '../core/gameSystem/PlayerTargetSystem';
import { PlayerTargetSystem } from '../core/gameSystem/PlayerTargetSystem';
import type { Player } from '../core/Player';
import { Helpers } from '../core/utils/Helpers';
import { TextHelper } from '../core/utils/TextHelper';
import { PurgeSystem } from './PurgeSystem';
import { SelectCardSystem } from './SelectCardSystem';

export interface IInheritProperties extends IPlayerTargetSystemProperties {
    activePromptTitle?: string;

    /** The trait the inherited card must have, e.g. "inherit Jedi" */
    trait: Trait;
}

/**
 * "Inherit [trait]": the player may purge another card with that trait from their discard pile.
 *
 * Inheriting is always optional, as disclosing is ({@link DiscloseAspectsSystem}): the player is offered
 * "Choose nothing", and choosing it cancels the inherit event so that an "if you do" does not resolve.
 * Unlike disclose, there is nothing hidden to protect, since discard piles are public, so an inherit the
 * player can't make just resolves with no prompt.
 *
 * The resolved event carries the trait as `inheritedTrait` and the purged card as `inheritedCard`.
 */
export class InheritSystem<TContext extends AbilityContext = AbilityContext> extends PlayerTargetSystem<TContext, IInheritProperties> {
    public override readonly name = 'inherit';
    public override readonly eventName = EventName.OnCardInherited;

    // eslint-disable-next-line @typescript-eslint/no-empty-function
    public eventHandler(): void {}

    public override queueGenerateEventGameSteps(events: GameEvent[], context: TContext, additionalProperties: Partial<IInheritProperties> = {}): void {
        for (const target of this.targets(context, additionalProperties)) {
            if (!target.isPlayer() || !this.canAffect(target, context, additionalProperties)) {
                continue;
            }

            const event = this.generateRetargetedEvent(target, context, additionalProperties);
            events.push(event);

            // the select card system resolves relative to the player who is inheriting
            const newContext = context.copy({ player: target }) as TContext;
            this.generateSelectCardSystem(newContext, additionalProperties, event)
                .queueGenerateEventGameSteps(events, newContext);
        }
    }

    protected override addPropertiesToEvent(event, player: Player, context: TContext, additionalProperties: Partial<IInheritProperties> = {}): void {
        super.addPropertiesToEvent(event, player, context, additionalProperties);

        const { trait } = this.generatePropertiesFromContext(context, additionalProperties);
        event.inheritedTrait = trait;
    }

    public override defaultTargets(context: TContext): Player[] {
        return [context.player];
    }

    public override canAffectInternal(
        player: Player,
        context: TContext,
        additionalProperties?: Partial<IInheritProperties>,
        mustChangeGameState?: GameStateChangeRequired
    ): boolean {
        const newContext = context.copy({ player }) as TContext;
        return this.generateSelectCardSystem(newContext, additionalProperties)
            .hasLegalTarget(newContext, null, mustChangeGameState);
    }

    private generateSelectCardSystem(
        context: TContext,
        additionalProperties: Partial<IInheritProperties> = {},
        event: any = null
    ): SelectCardSystem<TContext> {
        const { trait, activePromptTitle } = this.generatePropertiesFromContext(context, additionalProperties);

        return new SelectCardSystem<TContext>({
            activePromptTitle: activePromptTitle ?? `Inherit ${TextHelper.trait(trait)}: choose another ${TextHelper.trait(trait)} card in your discard pile to purge`,
            zoneFilter: ZoneName.Discard,
            controller: RelativePlayer.Self,
            mode: TargetMode.Single,
            // inheriting is always optional. Disclose gets this for free from choosing in a hidden zone: the hand
            optional: true,
            cardCondition: (card, context) => card !== context.source && card.hasSomeTrait(trait),
            immediateEffect: new PurgeSystem<TContext>({}),
            cancelHandler: event ? () => event.cancel() : null,
            onSelectHandler: (cards) => this.setInheritedCard(event, cards),
            cancelIfNoTargets: true,
        });
    }

    private setInheritedCard(event: any, selectedCards: Card | Card[]) {
        if (event) {
            event.inheritedCard = Helpers.asArray(selectedCards)[0];
        }
    }
}

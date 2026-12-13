import { CardAbility } from './CardAbility';
import { TriggeredAbilityContext } from './TriggeredAbilityContext';
import { EventName, PlayType, StandardTriggeredAbilityType } from '../Constants';
import { AbilityType, EffectName, GameStateChangeRequired, RelativePlayer, Stage } from '../Constants';
import type { IEventRegistration, ITriggeredAbilityProps, WhenType, WhenTypeOrStandard } from '../../Interfaces';
import type { GameEvent } from '../event/GameEvent';
import type { Card } from '../card/Card';
import type { Game } from '../Game';
import { Contract } from '../utils/Contract';
import type { ITriggeredAbilityTargetResolver } from '../../TargetInterfaces';
import type { TriggeredAbilityWindow } from '../gameSteps/abilityWindow/TriggeredAbilityWindow';
import type { Player } from '../Player';
import type { AbilityContext } from './AbilityContext';
import { registerState, registerStateBase, statePrimitive } from '../GameObjectUtils';
import type { IGameObjectBaseState } from '../GameObjectBase';
import * as AttackHelpers from '../attack/AttackHelpers';
import { UnlimitedAbilityLimit } from './AbilityLimit';
import type { PlotAbility } from '../../abilities/keyword/PlotAbility';

// STATE: Interface needed for onAfterSetState and cleanupOnRemove.
export interface ITriggeredAbilityState extends IGameObjectBaseState {
    isRegistered: boolean;
}

/**
 * Represents a reaction ability provided by card text.
 *
 * Properties:
 * when    - object whose keys are event names to listen to for the reaction and
 *           whose values are functions that return a boolean about whether to
 *           trigger the reaction when that event is fired. For example, to
 *           trigger only at the end of the challenge phase, you would do:
 *           when: {
 *               onPhaseEnded: event => event.phase === 'conflict'
 *           }
 *           Multiple events may be specified for cards that have multiple
 *           possible triggers for the same reaction.
 * title   - string which is displayed to the player to reference this ability
 * cost    - object or array of objects representing the cost required to be
 *           paid before the action will activate. See Costs.
 * target  - object giving properties for the target API
 * handler - function that will be executed if the player chooses 'Yes' when
 *           asked to trigger the reaction. If the reaction has more than one
 *           choice, use the choices sub object instead. Defaults to
 *           {@link CardAbilityStep.executeGameActions}
 * limit   - optional AbilityLimit object that represents the max number of uses
 *           for the reaction as well as when it resets.
 * zone - string or array of strings indicating the zone the card should
 *            be in order to activate the reaction. Defaults to 'play area'.
 */

@registerStateBase()
export abstract class TriggeredAbilityBase extends CardAbility {
    public readonly when?: WhenType;
    public readonly aggregateWhen?: (events: GameEvent[], context: TriggeredAbilityContext) => boolean;
    public readonly anyPlayer: boolean;
    public readonly collectiveTrigger: boolean;
    public readonly standardTriggerTypes: StandardTriggeredAbilityType[] = [];

    protected eventRegistrations?: IEventRegistration<(event: GameEvent, window: TriggeredAbilityWindow) => void>[];

    private readonly mustChangeGameState: GameStateChangeRequired;

    private readonly effectCondition?: (context: TriggeredAbilityContext) => boolean;

    @statePrimitive() private accessor isRegistered = false;

    public get isOnAttackAbility() {
        return this.standardTriggerTypes.includes(StandardTriggeredAbilityType.OnAttack);
    }

    public get isWhenDefeated() {
        return this.standardTriggerTypes.includes(StandardTriggeredAbilityType.WhenDefeated);
    }

    /** True if "When Defeated" is this ability's only trigger (i.e. not combined with e.g. "When Played") */
    public get isOnlyWhenDefeated() {
        return this.isWhenDefeated && this.when != null && Object.keys(this.when).length === 1;
    }

    public get isWhenPlayed() {
        return this.standardTriggerTypes.some((trigger) =>
            trigger === StandardTriggeredAbilityType.WhenPlayed ||
            trigger === StandardTriggeredAbilityType.WhenPlayedUsingSmuggle
        );
    }

    public get isWhenPlayedUsingSmuggle() {
        return this.standardTriggerTypes.includes(StandardTriggeredAbilityType.WhenPlayedUsingSmuggle);
    }

    /** Whether this is a card's Plot keyword ability, which plays the card from its controller's resources when they deploy a leader */
    public isPlotAbility(): this is PlotAbility {
        return false;
    }

    public constructor(
        game: Game,
        card: Card,
        properties: ITriggeredAbilityProps,
        abilityType: AbilityType = AbilityType.Triggered
    ) {
        super(game, card, properties, abilityType);

        Contract.assertTrue(card.canRegisterTriggeredAbilities(), `Card '${card.internalName}' cannot have triggered abilities`);

        if ('when' in properties) {
            const { when, standardTriggerTypes } = this.parseStandardTriggerTypes(properties.when);
            this.when = when;
            this.standardTriggerTypes = standardTriggerTypes;
        } else if ('aggregateWhen' in properties) {
            this.aggregateWhen = properties.aggregateWhen;
        }

        this.collectiveTrigger = !!properties.collectiveTrigger;

        this.mustChangeGameState = !!this.properties.ifYouDo || !!this.properties.ifYouDoNot
            ? GameStateChangeRequired.MustFullyResolve
            : GameStateChangeRequired.MustFullyOrPartiallyResolve;

        if ('attackerMustSurvive' in properties && properties.attackerMustSurvive) {
            const cardsDefeatedThisPhaseWatcher = this.game.abilityHelper.stateWatchers.cardsDefeatedThisPhase();
            this.effectCondition = (context: TriggeredAbilityContext) =>
                AttackHelpers.attackerSurvived(context.event.attack, cardsDefeatedThisPhaseWatcher);
        }
    }

    public eventHandler(event, window) {
        Contract.assertNotNullLike(window);
        Contract.assertTrue(this.card.canRegisterTriggeredAbilities());

        if (!this.isActiveForEvents([event], window)) {
            return;
        }

        // IMPORTANT: the below code is referenced in the debugging guide (docs/debugging-guide.md). If you make changes here, make sure to update that document as well.
        for (const player of this.game.getPlayers()) {
            const context = this.createContext(player, event);
            if (
                this.isTriggeredByEvent(event, context) &&
                this.meetsRequirements(context) === ''
            ) {
                window.addTriggeredAbilityToWindow(context);
            }
        }
    }

    /**
     * Whether this ability is currently on its card and eligible to trigger off `event`. An ability that is
     * registered but inactive (e.g. blanked) when the event is emitted misses its window: the event is emitted
     * again after resolution, and coming back online because of it must not let the ability trigger then.
     */
    private isActiveForEvents(events: GameEvent[], window: TriggeredAbilityWindow): boolean {
        Contract.assertTrue(this.card.canRegisterTriggeredAbilities());

        // an ability held by a lasting effect isn't on its card's ability list, and stays active for as long as the effect applies
        const isOnCard = this.lastingEffectSource != null || this.card.getTriggeredAbilities().includes(this);

        if (!isOnCard || this.isLostWhenDefeatedTrigger(events)) {
            for (const event of events) {
                window.markTriggerMissed(this, event);
            }
            return false;
        }
        return !events.some((event) => window.hasMissedTrigger(this, event));
    }

    /**
     * True if the card has lost its "When Defeated" abilities and these events would trigger this ability through
     * its When Defeated condition. A When Defeated-only ability is already removed by getTriggeredAbilities(), so
     * this is for combined triggers (e.g. "When Played/When Defeated"): only the defeat event is blocked, so the
     * other half keeps working.
     */
    private isLostWhenDefeatedTrigger(events: GameEvent[]): boolean {
        return this.isWhenDefeated &&
          events.some((event) => event.name === EventName.OnCardDefeated) &&
          this.card.hasOngoingEffect(EffectName.LoseWhenDefeatedAbilities);
    }

    public override getTitle(context?: AbilityContext): string {
        if (context?.isTriggered() && context.overrideTitle) {
            return context.overrideTitle;
        }
        return super.getTitle(context);
    }

    private parseStandardTriggerTypes(when: WhenTypeOrStandard): {
        when: WhenType;
        standardTriggerTypes: StandardTriggeredAbilityType[];
    } {
        const updatedWhen: WhenType = {};
        const standardTriggerTypes = [];

        for (const [trigger, value] of Object.entries(when)) {
            if (typeof value === 'boolean') {
                switch (trigger) {
                    case StandardTriggeredAbilityType.WhenDefeated:
                        updatedWhen[EventName.OnCardDefeated] = (event, context) => event.card === context.source;
                        break;
                    case StandardTriggeredAbilityType.OnAttack:
                        updatedWhen[EventName.OnAttackDeclared] = (event, context) => event.attack.attacker === context.source;
                        break;
                    case StandardTriggeredAbilityType.OnDefense:
                        updatedWhen[EventName.OnAttackDeclared] = (event, context) => event.attack.getAllTargets().includes(context.source);
                        break;
                    case StandardTriggeredAbilityType.WhenPlayed:
                        updatedWhen[EventName.OnCardPlayed] = (event, context) => event.card === context.source;
                        break;
                    case StandardTriggeredAbilityType.WhenPlayedUsingSmuggle:
                        updatedWhen[EventName.OnCardPlayed] = (event, context) => event.card === context.source && event.playType === PlayType.Smuggle;
                        break;
                    default:
                        Contract.fail(`Unexpected standard trigger type: ${trigger}`);
                }

                standardTriggerTypes.push(trigger);
            } else {
                updatedWhen[trigger] = value;
            }
        }

        return { when: updatedWhen, standardTriggerTypes };
    }

    protected override controllerMeetsRequirements(context): boolean {
        let controller = context.source.controller;

        // If the event's card is the source of the ability, use the last known controller of the card instead of the source's controller.
        // This is because when resolving triggered abilities like "when defeated", the defeated card is in the discard pile already
        // and it might have changed controller.
        if (context.event.card === context.source && context.event.lastKnownInformation) {
            controller = context.event.lastKnownInformation.controller;
        } else if ('newController' in context.event) {
            // Only override the controller if the source is actually the card whose controller is changing.
            const upgradeCard = context.event.upgradeCard;
            const sourceIsCardChangingController = upgradeCard != null
                ? upgradeCard === context.source
                : context.event.card === context.source;
            if (sourceIsCardChangingController) {
                controller = context.event.newController;
            }
        }

        switch (this.canBeTriggeredBy) {
            case RelativePlayer.Self:
                return context.player === controller;
            case RelativePlayer.Opponent:
                return context.player === controller.opponent;
            default:
                Contract.fail(`Unexpected value for relative player: ${this.canBeTriggeredBy}`);
        }
    }

    // LKI migration, temporary: the context's source is the card's current copy, also where the triggering event names
    // an earlier copy of it: contexts hold the card itself until D-40's flip, so the copy does not matter yet.
    // D-40's C4 (phase 2, widened) binds it to the event's reference when the event names this card (long-term-project-docs/lki-migration-guide.md, "Coming next").
    // Final form, roughly: `source: this.eventRefToOwnCard(event) ?? exposeCard(this.card),` among the new context's properties, `eventRefToOwnCard` returning the event's reference from `card` (`upgradeCard` for an upgrade's event), the attacker or an attack target when that names this card (open question 2).
    public override createContext(player = this.card.controller, event) {
        return new TriggeredAbilityContext({
            ...super.getContextProperties(player, event),
            event,
            stage: Stage.Trigger
        });
    }

    public override checkGameActionsForPotential(context) {
        if (this.effectCondition && !this.effectCondition(context)) {
            return false;
        }

        return this.immediateEffect.hasLegalTarget(context, {}, this.mustChangeGameState);
    }

    public override canResolveSomeTarget(context: TriggeredAbilityContext): boolean {
        if (this.effectCondition && !this.effectCondition(context)) {
            return false;
        }

        return super.canResolveSomeTarget(context);
    }

    protected override buildTargetResolver(name: string, properties: ITriggeredAbilityTargetResolver) {
        const propsMustChangeGameState = { mustChangeGameState: this.mustChangeGameState, ...properties };

        return super.buildTargetResolver(name, propsMustChangeGameState);
    }

    public registerEvents() {
        if (this.eventRegistrations) {
            return;
        }

        // STATE TODO: aggregateWhen is readonly, which means we can reliably recreate the eventRegistrations array in this case.
        this.eventRegistrations = this.buildWhenEvents();

        this.eventRegistrations.forEach((event) => {
            this.game.on(event.name, event.handler);
        });
        this.isRegistered = true;
    }

    public resetLimitForNewZone() {
        if (!this.limit || this.limit.isEpicActionLimit()) {
            return;
        }

        if (this.limit instanceof UnlimitedAbilityLimit) {
            this.limit.reset();
            return;
        }

        // Pending triggers must retain their original shared limit even if the
        // source leaves play and returns before those triggers resolve.
        this.limit.unregisterEvents();
        this.limit = this.limit.clone();
        this.limit.ability = this;
        this.limit.registerEvents();
    }

    public unregisterEvents() {
        if (!this.eventRegistrations) {
            return;
        }

        // There is nothing unique about the event registration, as long as it's recorded as registered and supposed to be registered, we can keep it in place.
        this.eventRegistrations.forEach((event) => {
            this.game.removeListener(event.name, event.handler);
        });
        this.eventRegistrations = null;
        this.isRegistered = false;
    }

    private buildWhenEvents(): IEventRegistration<(event: GameEvent, window: TriggeredAbilityWindow) => void>[] {
        if (this.aggregateWhen) {
            const event: IEventRegistration<(event: GameEvent, window: TriggeredAbilityWindow) => void> = {
                name: 'aggregateEvent:' + this.type,
                handler: (events, window) => this.checkAggregateWhen(events, window)
            };
            return [event];
        }

        const eventNames = Object.keys(this.when);
        return eventNames.map((eventName) => {
            return {
                name: eventName + ':' + this.type,
                handler: (event, window) => this.eventHandler(event, window)
            };
        });
    }

    private isTriggeredByEvent(event, context) {
        const listener = this.when[event.name];

        return listener && listener(event, context);
    }

    protected override buildSubAbilityStepContext(subAbilityStepProps, canBeTriggeredBy: Player, parentContext: AbilityContext) {
        const context = super.buildSubAbilityStepContext(subAbilityStepProps, canBeTriggeredBy, parentContext);

        // If the parent context is a triggered ability context, use its event
        if (parentContext.isTriggered()) {
            return new TriggeredAbilityContext({
                ...context.getProps(),
                event: parentContext.event
            });
        }
        return context;
    }

    // STATE TODO: When does this trigger get removed? Do we need to handle it here?
    private checkAggregateWhen(events, window) {
        if (!this.card.canRegisterTriggeredAbilities() || !this.isActiveForEvents(events, window)) {
            return;
        }

        for (const player of this.game.getPlayers()) {
            const context = this.createContext(player, events);
            if (
                this.aggregateWhen(events, context) &&
                this.meetsRequirements(context) === ''
            ) {
                window.addTriggeredAbilityToWindow(context);
            }
        }
    }

    protected override afterSetState(oldState: ITriggeredAbilityState): void {
        if (this.isRegistered !== oldState.isRegistered) {
            if (this.isRegistered) {
                this.registerEvents();
            } else {
                this.unregisterEvents();
            }
        }
    }

    public override cleanupOnRemove(oldState: ITriggeredAbilityState): void {
        if (oldState.isRegistered) {
            this.unregisterEvents();
        }
    }
}

// This class intentionally adds no logic.
// @registerState classes are terminal (cannot be further extended), but we still need
// a concrete, instantiable type for TriggeredAbilityBase.
@registerState()
export class TriggeredAbility extends TriggeredAbilityBase { }

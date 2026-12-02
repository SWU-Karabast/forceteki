import { BaseStepWithPipeline } from './BaseStepWithPipeline.js';
import { SimpleStep } from './SimpleStep.js';
import { Stage, EventName, RelativePlayer, GameErrorSeverity } from '../Constants.js';
import { GameEvent } from '../event/GameEvent.js';
import type { Game } from '../Game.js';
import type { AbilityContext } from '../ability/AbilityContext.js';
import type { ITargetResult } from '../ability/abilityTargets/TargetResolver.js';
import type { ICost, ICostResult } from '../cost/ICost.js';
import type { Player } from '../Player.js';
import { Helpers } from '../utils/Helpers.js';
import { Contract } from '../utils/Contract.js';
import { getTriggerSourceCardSummary } from './abilityWindow/TriggerWindowBase.js';
import { SwuPgnChoice } from '../swupgn/ISwuPgnWriterHooks';

export interface IPassAbilityHandler {
    buttonText: string;
    arg: string;
    hasBeenShown: boolean;
    playerChoosing: Player;
    handler: () => void;
}

/**
 * Represents the possible pre-resolved choices for an optional triggered ability. The player
 * can make this choice in the simultaneous trigger prompt, and their pre-selected choice must
 * be carried through to ability resolution.
 *
 * Carrying this choice through to ability resolution ensures the player does not see the interstitial
 * Trigger/Pass prompt.
 */
export enum PreResolvedOptionalChoice {

    /** The player chose to trigger the ability */
    Trigger = 'trigger',

    /** The player chose to pass the ability */
    Pass = 'pass'
}

export class AbilityResolver extends BaseStepWithPipeline {
    public context: AbilityContext;
    public resolutionCommitted: boolean;
    public canCancel: boolean;
    public cancelled: boolean;

    private events: GameEvent[];
    private targetResults: ITargetResult;
    private costResults: ICostResult;
    private earlyTargetingOverride?: ITargetResult;
    private ignoredRequirements: string[];
    private currentAbilityResolver: AbilityResolver | null;
    private passButtonText: string;
    private passAbilityHandler?: IPassAbilityHandler;

    /** Set when an optional trigger's Trigger/Pass choice was already made inline; see {@link PreResolvedOptional}. */
    private readonly preResolvedOptional?: PreResolvedOptionalChoice;

    public constructor(
        game: Game,
        context: AbilityContext,
        optional = false,
        canCancel?: boolean,
        earlyTargetingOverride?: ITargetResult,
        ignoredRequirements: string[] = [],
        preResolvedOptional?: PreResolvedOptionalChoice
    ) {
        super(game);

        this.preResolvedOptional = preResolvedOptional;

        this.context = context;
        this.events = [];
        this.targetResults = {};
        this.costResults = this.getCostResults();
        this.earlyTargetingOverride = earlyTargetingOverride;
        this.ignoredRequirements = ignoredRequirements;
        this.initialise();

        /** Indicates that we should skip all remaining ability resolution steps */
        this.cancelled = false;

        /**
         * Indicates to the calling pipeline that this ability is done resolving.
         * Otherwise, repeat ability resolution (e.g. if the user clicked "cancel" halfway through)
         */
        this.resolutionCommitted = false;

        // if canCancel is not provided, we default to true if there is no previous ability resolver
        // this prevents us from trying to cancel an "inner" ability while the outer one still resolves
        // TODO: fix this flow so cancelling is more flexible
        this.canCancel = canCancel ?? game.currentAbilityResolver == null;

        this.currentAbilityResolver = game.currentAbilityResolver;
        game.currentAbilityResolver = this;

        // this is used when a triggered ability is marked optional to ensure that a "Pass" button
        // appears at the appropriate times during the prompt flow for that ability
        // TODO: add interface for this in Interfaces.ts when we convert to TS
        if (this.context.ability.optionalButtonTextOverride) {
            this.passButtonText = this.context.ability.optionalButtonTextOverride;
        } else {
            this.passButtonText = this.context.ability.isAttackAction() ? 'Pass attack' : 'Pass';
        }

        // If the player already chose to Trigger this optional ability inline (in the simultaneous-trigger
        // prompt), skip the interstitial pass flow entirely — no pass handler is needed and no pass button
        // should appear on target selection.
        this.passAbilityHandler = (!!this.context.ability.optional || optional) ? {
            buttonText: this.passButtonText,
            arg: 'passAbility',
            hasBeenShown: false,
            playerChoosing: (this.context.ability.playerChoosingOptional ?? RelativePlayer.Self) === RelativePlayer.Self
                ? this.context.player
                : this.context.player.opponent,
            handler: () => {
                this.cancelled = true;
                this.resolutionCommitted = true;
                this.game.swuPgnWriter?.onChoice(this.context, this.passAbilityHandler.playerChoosing, SwuPgnChoice.Decline, '');
            }
        } : null;
    }

    /** The resolver that was resolving when this one was created: the ability this one resolves inside, if any. */
    public get outerResolver(): AbilityResolver | null {
        return this.currentAbilityResolver;
    }

    private initialise() {
        this.pipeline.initialise([
            new SimpleStep(this.game, () => this.checkAbility(), 'checkAbility'),
            new SimpleStep(this.game, () => this.resolveEarlyTargets(), 'resolveEarlyTargets'),
            new SimpleStep(this.game, () => this.checkForCancelOrPass(), 'checkForCancelOrPass'),
            new SimpleStep(this.game, () => this.checkCustomConfirmation(), 'checkCustomConfirmation'),
            new SimpleStep(this.game, () => this.openInitiateAbilityEventWindow(), 'openInitiateAbilityEventWindow'),
            new SimpleStep(this.game, () => this.resetGameAbilityResolver(), 'resetGameAbilityResolver')
        ]);
    }

    private checkAbility() {
        if (this.cancelled) {
            return;
        }

        this.context.stage = Stage.PreTarget;

        // If a triggered reveal-from-hidden-zone ability has no card to reveal, queue a masking pause before any
        // cancellation below. This happens regardless of how the ability then resolves (cancelled for no legal
        // effect, or resolving a dependent "then"/"if you do" to nothing), so the pause is indistinguishable from a
        // player who could reveal but declined and never leaks that their hidden cards can't satisfy the reveal.
        const revealMaskingPlayer = this.context.ability.getRevealMaskingPlayer(this.context);
        if (revealMaskingPlayer) {
            this.game.promptForPassDelay(revealMaskingPlayer, {
                source: this.context.source.name,
                activePromptTitle: 'Pausing for Reveal'
            });
        }

        if (this.context.ability.meetsRequirements(this.context, this.ignoredRequirements, true) !== '') {
            this.cancelled = true;
            this.resolutionCommitted = true;
            if (revealMaskingPlayer) {
                // the pause above hides whether the player could not or would not: the record says "no" for both
                this.game.swuPgnWriter?.onChoice(this.context, revealMaskingPlayer, SwuPgnChoice.Decline, '');
            }
            return;
        }

        // The player already chose to decline this optional ability inline (in the simultaneous-trigger
        // prompt), so cancel it here without prompting. The cancelled resolution still runs any
        // "if you do not" clause via executeHandler -> checkResolveThenIfYouDoNot.
        if (this.preResolvedOptional === PreResolvedOptionalChoice.Pass) {
            this.cancelled = true;
            this.resolutionCommitted = true;
            this.game.swuPgnWriter?.onChoice(this.context, this.passAbilityHandler?.playerChoosing ?? this.context.player, SwuPgnChoice.Decline, '');
            return;
        }

        // if the opponent is choosing whether or not to pass, show that prompt at this stage before any targeting / costs happen
        if (this.passAbilityHandler?.playerChoosing !== this.context.player) {
            this.checkForPass();
        }
    }

    private resolveEarlyTargets() {
        if (this.cancelled) {
            return;
        }

        if (this.earlyTargetingOverride) {
            this.targetResults = this.earlyTargetingOverride;
            return;
        }

        if (
            !this.context.ability.cannotTargetFirst &&
            !this.context.ability.hasTargetsChosenByPlayer(this.context, this.context.player.opponent)
        ) {
            // if the opponent is the one choosing whether to pass or not, we don't include the pass handler in the target resolver
            const passAbilityHandler = this.passAbilityHandler?.playerChoosing === this.context.player ? this.passAbilityHandler : null;

            this.targetResults = this.context.ability.resolveEarlyTargets(this.context, passAbilityHandler, this.canCancel);
        }
    }

    private checkForCancelOrPass() {
        if (this.cancelled) {
            return;
        }

        this.checkTargetResultCancelState();

        if (!this.cancelled && this.passAbilityHandler && !this.passAbilityHandler.hasBeenShown) {
            if (this.context.ability.immediateEffect?.canShowAbilityPassOption(this.context, this.passAbilityHandler.playerChoosing)) {
                this.handPassOptionToImmediateEffect();
            } else {
                this.checkForPass();
            }
        }
    }

    /**
     * Lets the immediate effect show the Pass option in its own prompt instead of the "You may trigger this ability"
     * prompt. Passing there resolves the ability without effect rather than cancelling it.
     */
    private handPassOptionToImmediateEffect() {
        const ability = this.context.ability;
        Contract.assertFalse(
            ability.isCardAbilityStep() && !!(ability.properties?.then || ability.properties?.ifYouDo || ability.properties?.ifYouDoNot),
            `Ability '${ability}' passes from its immediate effect's prompt, which does not support then / ifYouDo / ifYouDoNot`
        );

        this.passAbilityHandler.hasBeenShown = true;
        this.context.abilityPassOption = {
            buttonText: this.passAbilityHandler.buttonText,
            player: this.passAbilityHandler.playerChoosing,
            shown: false
        };
    }

    private checkCustomConfirmation() {
        this.context.ability.promptCustomConfirmation(
            this.context,
            () => {
                this.cancelled = true;
            }
        );
    }

    // TODO: figure out our story for snapshots
    // createSnapshot() {
    //     if([CardType.Unit, CardType.Base, CardType.Leader, CardType.Upgrade].includes(this.context.source.getType())) {
    //         this.context.cardStateWhenInitiated = this.context.source.createSnapshot();
    //     }
    // }

    private openInitiateAbilityEventWindow() {
        if (this.cancelled) {
            this.checkResolveThenIfYouDoNot();
            return;
        }
        let eventName = EventName.OnAbilityResolverInitiated;
        let eventProps = {};
        if (this.context.ability.isCardAbility()) {
            eventName = EventName.OnCardAbilityInitiated;
            eventProps = {
                card: this.context.source,
                ability: this.context.ability
            };
            if (this.context.ability.isActivatedAbility()) {
                this.events.push(new GameEvent(EventName.OnCardAbilityTriggered, this.context, {
                    player: this.context.player,
                    card: this.context.source
                }));
            }
        }
        this.events.push(new GameEvent(eventName, this.context, eventProps, () => this.queueInitiateAbilitySteps()));
        this.game.openEventWindow(this.events, this.context.ability.triggerHandlingMode);
    }

    // if there is an "if you do not" part of this ability, we need to resolve it if the main ability doesn't resolve
    private checkResolveThenIfYouDoNot() {
        if (!this.cancelled || !this.resolutionCommitted) {
            return;
        }

        if (
            this.context.ability.isCardAbilityStep() &&
            (this.context.ability.properties?.ifYouDoNot || this.context.ability.properties?.then)
        ) {
            const subAbilityStepContext = this.context.ability.getSubAbilityStepContext(this.context);
            if (subAbilityStepContext) {
                this.game.resolveAbility(subAbilityStepContext);
            }
        }
    }

    private queueInitiateAbilitySteps() {
        this.game.queueSimpleStep(() => this.resolveCosts(), 'resolveCosts');
        this.game.queueSimpleStep(() => this.payCosts(), 'payCosts');
        this.game.queueSimpleStep(() => this.resolveTargets(), 'resolveTargets');
        this.game.queueSimpleStep(() => this.checkForCancel(), 'checkForCancel');
        this.game.queueSimpleStep(() => this.executeHandler(), 'executeHandler');
    }

    private checkForCancel() {
        if (this.cancelled) {
            return;
        }

        this.checkTargetResultCancelState();
    }

    private checkTargetResultCancelState() {
        this.cancelled = this.targetResults.cancelled;

        if (
            !this.cancelled &&
            this.targetResults.hasEffectiveTargets === false &&
            this.context.ability.getCosts(this.context).length === 0
        ) {
            this.cancelled = true;
            this.resolutionCommitted = true;
        }
    }

    // TODO: add passHandler support here
    private resolveCosts() {
        if (this.cancelled) {
            return;
        }
        this.costResults.canCancel = this.canCancel;
        this.context.stage = Stage.Cost;

        const abilityCosts = this.context.ability.getCosts(this.context);
        for (const cost of abilityCosts) {
            if (cost.resolve) {
                cost.resolve(this.context, this.costResults);

                if (this.costResults.cancelled) {
                    this.cancelled = true;
                    return;
                }
            }
        }
    }

    private payCosts() {
        if (this.cancelled) {
            return;
        }

        const abilityCosts = this.context.ability.getCosts(this.context);

        let orderedAbilityCosts = abilityCosts;
        // Check if cost reordering is disabled for this ability
        if (!this.context.ability.isActionAbility() || !this.context.ability.disableCostReordering) {
            // prioritize any costs that have a targeting requirement first so that they can be cancellable
            const { trueAra: metaActionCosts, falseAra: otherCosts } = Helpers.splitArray(abilityCosts, (cost) => cost.isMetaActionCost());
            orderedAbilityCosts = metaActionCosts.concat(otherCosts);
        }

        this.context.player.hasResolvedAbilityThisTimepoint = true;
        for (const cost of orderedAbilityCosts) {
            this.game.queueSimpleStep(() => this.queueGameStepsForCost(cost), `queue cost '${cost.getName()}'`);
        }

        this.game.queueSimpleStep(() => {
            if (!this.cancelled && !this.costResults.cancelled) {
                this.resolutionCommitted = true;
            }
        }, 'mark resolution required');
    }

    private queueGameStepsForCost(cost: ICost) {
        if (this.cancelled) {
            return;
        }

        const costEvents = [];
        cost.queueGameStepsForAdjustmentsAndPayment(costEvents, this.context, this.costResults);

        this.game.queueSimpleStep(() => {
            if (this.costResults.cancelled) {
                if (this.costResults.unpayable) {
                    // payment could not be completed and the player didn't undo, so it is abandoned (see CostPaymentRecovery).
                    // costs already paid are not refunded, so the resolution is still committed
                    this.resolutionCommitted = true;
                    this.game.addMessage(
                        '{0} abandons {1} {2}. Costs already paid are not refunded',
                        this.context.player,
                        this.context.ability.isPlayCardAbility() ? 'playing' : 'using',
                        this.context.source
                    );
                } else if (this.resolutionCommitted) {
                    this.game.addMessage('{0} attempted to use {1}, but did not successfully pay the required costs', this.context.player, this.context.source);
                }
                this.cancelled = true;
                return;
            }

            if (costEvents.length > 0) {
                this.costResults.canCancel = false;
                this.resolutionCommitted = true;
                this.game.openEventWindow(costEvents);
            }
        }, `check + pay cost '${cost.getName()}'`);
    }

    private resolveTargets() {
        if (this.cancelled) {
            return;
        }
        this.context.stage = Stage.Target;

        const ability = this.context.ability;

        if (ability.hasTargetsChosenByPlayer(this.context, this.context.player.opponent)) {
            this.context.player.hasResolvedAbilityThisTimepoint = true;
        }

        if (this.context.ability.hasTargets() && !ability.hasSomeLegalTarget(this.context) && !ability.canResolveWithoutLegalTargets) {
            // Ability cannot resolve, so display a message and cancel it
            this.game.addMessage('{0} attempted to use {1}, but there are insufficient legal targets', this.context.player, this.context.source);
            this.cancelled = true;
        } else if (this.targetResults.delayTargeting) {
            // Targeting was delayed due to an opponent needing to choose targets (which shouldn't happen until costs have been paid), so continue
            this.targetResults = ability.resolveRemainingTargets(this.context, this.targetResults.delayTargeting, null);
        } else if (this.targetResults.payCostsFirst || !ability.checkAllTargets(this.context)) {
            // Targeting was stopped by the player choosing to pay costs first, or one of the chosen targets is no longer legal. Retarget from scratch
            this.targetResults = ability.resolveTargets(this.context, null);
        }
    }

    private executeHandler() {
        if (this.cancelled) {
            this.checkResolveThenIfYouDoNot();
            for (const event of this.events) {
                event.cancel();
            }

            // if the ability was cancelled after costs were paid, the limit is still used
            if (this.resolutionCommitted && this.context.ability.getCosts(this.context).length > 0) {
                this.context.incrementLimit();
            }
            return;
        }

        this.context.player.hasResolvedAbilityThisTimepoint = true;

        this.context.incrementLimit();

        this.context.ability.displayMessage(this.context);
        this.context.stage = Stage.Effect;

        this.context.ability.executeHandler(this.context);
    }

    private resetGameAbilityResolver() {
        this.game.currentAbilityResolver = this.currentAbilityResolver;
    }

    public override continue() {
        try {
            return this.pipeline.continue(this.game);
        } catch (err) {
            this.game.reportError(err, GameErrorSeverity.SevereGameMessageOnly);

            // if we hit an error resolving an ability, try to close out the ability gracefully and move on
            // to see if we can preserve a playable game state
            this.cancelled = true;
            this.resolutionCommitted = true;

            return true;
        }
    }

    private getCostResults(): ICostResult {
        return {
            cancelled: false,
            canCancel: this.canCancel
        };
    }

    private checkForPass() {
        if (this.cancelled) {
            return;
        } else if (this.costResults.cancelled) {
            this.cancelled = true;
            return;
        }

        if (
            this.preResolvedOptional !== PreResolvedOptionalChoice.Trigger &&
            this.passAbilityHandler &&
            !this.passAbilityHandler.hasBeenShown
        ) {
            this.passAbilityHandler.hasBeenShown = true;

            this.game.promptWithOptionalTrigger(this.passAbilityHandler.playerChoosing, {
                sourceCard: getTriggerSourceCardSummary(this.context.source),
                abilityText: this.getAbilityPromptTitle(this.context),
                passButtonText: this.passAbilityHandler.buttonText,
                onTrigger: () => undefined,
                onPass: () => this.passAbilityHandler.handler()
            });
        }
    }

    private getAbilityPromptTitle(context) {
        if (context.overrideTitle) {
            return context.overrideTitle;
        }
        return context.ability.getTitle(context);
    }

    public override toString() {
        return `'AbilityResolver: ${this.context.ability}'`;
    }
}

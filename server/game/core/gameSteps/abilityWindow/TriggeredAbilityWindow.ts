import type { TriggeredAbilityContext } from '../../ability/TriggeredAbilityContext';
import type { Card } from '../../card/Card';
import { AbilityType, PlotRevealStatus, RelativePlayer, ZoneName } from '../../Constants';
import type { EventWindow } from '../../event/EventWindow';
import type { Game } from '../../Game';
import { PreResolvedOptionalChoice } from '../AbilityResolver';
import type { IResolutionChoice } from '../PromptInterfaces';
import { TriggerWindowBase } from './TriggerWindowBase';
import { queuePlotRevealSteps } from '../../../abilities/keyword/PlotReveal';

export class TriggeredAbilityWindow extends TriggerWindowBase {
    private plotRevealsChecked = false;

    /** The cards revealed to be played using Plot off a leader deploy in this window, each with its identity as revealed */
    private readonly cardsRevealedForPlot = new Map<Card, number>();

    /**
     * The cards revealed to be played using Plot off a leader deploy in this window that are still in the resources they
     * were revealed from, each with where it stands. A card that is passed on stays revealed until the window is done.
     */
    public get plotRevealStatuses(): Map<Card, PlotRevealStatus> {
        const statuses = new Map<Card, PlotRevealStatus>();

        if (this.cardsRevealedForPlot.size === 0) {
            return statuses;
        }

        const cardsWithPlotTrigger = new Set(
            this.triggeredAbilities
                .filter((trigger) => trigger.ability.isPlotAbility())
                .map((trigger) => trigger.source)
        );

        for (const [card, identityIdAsRevealed] of this.cardsRevealedForPlot) {
            // one that was played is no longer revealed, even if something has since put it back in the resources
            if (card.zoneName === ZoneName.Resource && card.identityId === identityIdAsRevealed) {
                statuses.set(card, cardsWithPlotTrigger.has(card) ? PlotRevealStatus.Pending : PlotRevealStatus.Passed);
            }
        }

        return statuses;
    }

    public constructor(
        game: Game,
        triggerAbilityType: AbilityType.Triggered | AbilityType.DelayedEffect,
        eventWindow?: EventWindow
    ) {
        super(game, triggerAbilityType, eventWindow);
    }

    public override shouldCleanUpTriggers(): boolean {
        return !this.choosePlayerResolutionOrderComplete;
    }

    protected override queueStepsBeforeResolution(): boolean {
        if (this.plotRevealsChecked || this.triggerAbilityType !== AbilityType.Triggered) {
            return false;
        }

        this.plotRevealsChecked = true;

        return queuePlotRevealSteps(
            this.game,
            this.triggeringEvents,
            this.triggeredAbilities,
            (triggers) => this.removeUnresolvedTriggers(triggers),
            (cards) => cards.forEach((card) => this.cardsRevealedForPlot.set(card, card.identityId))
        );
    }

    public override addTriggeredAbilityToWindow(context: TriggeredAbilityContext) {
        // new triggers can't be added to a regular triggered ability window once it's started resolving, they all should have happened during event resolution
        this.assertWindowResolutionNotStarted('ability', context.source);

        super.addTriggeredAbilityToWindow(context);
    }

    protected resolveAbility(context: TriggeredAbilityContext, preResolvedOptional?: PreResolvedOptionalChoice) {
        // Triggered abilities can't be cancelled once they resolve (an optional one is declined via its
        // "Pass" button), so suppress the spurious "Cancel" button that a top-level resolver would show.
        const resolver = this.game.resolveAbility(context, ['player'], false, preResolvedOptional);
        this.game.queueSimpleStep(() => {
            if (resolver.resolutionCommitted) {
                this.postResolutionUpdate(resolver);
            }
        }, `Check resolution of triggered ability ${resolver.context.ability}`);
    }

    /**
     * An optional ("may") trigger gets its Trigger/Pass decision inline in the resolution-order prompt, skipping
     * the interstitial "You may trigger this ability" prompt. When the opponent is the chooser
     * (`playerChoosingOptional`), the choice is left without inline handlers and falls back to the interstitial.
     */
    protected override buildContextChoice(context: TriggeredAbilityContext): IResolutionChoice {
        const choice = super.buildContextChoice(context);

        const chooser = context.ability.playerChoosingOptional ?? RelativePlayer.Self;
        if (!context.ability.optional || chooser !== RelativePlayer.Self) {
            return choice;
        }

        return {
            ...choice,
            optional: {
                onTrigger: () => this.resolveAbility(context, PreResolvedOptionalChoice.Trigger),
                onPass: () => this.resolveAbility(context, PreResolvedOptionalChoice.Pass),
                passButtonText: context.ability.optionalButtonTextOverride ??
                  (context.ability.isAttackAction() ? 'Pass attack' : 'Pass'),
            },
        };
    }

    public override toString() {
        const windowName = this.triggerAbilityType === AbilityType.Triggered ? 'TriggeredAbilityWindow' : 'DelayedEffectWindow';
        return `'${windowName}: ${this.triggeringEvents.map((event) => event.name).join(', ')}'`;
    }
}

import { AbilityContext } from '../../core/ability/AbilityContext';
import type { TriggeredAbilityContext } from '../../core/ability/TriggeredAbilityContext';
import type { Card } from '../../core/card/Card';
import { EventName, RelativePlayer } from '../../core/Constants';
import type { GameEvent } from '../../core/event/GameEvent';
import type { Game } from '../../core/Game';
import { DefaultWaitingPromptTitle } from '../../core/gameSteps/prompts/UiPrompt';
import { OngoingEffectSource } from '../../core/ongoingEffect/OngoingEffectSource';
import type { Player } from '../../core/Player';
import { TextHelper } from '../../core/utils/TextHelper';

// The trigger window imports this module, and the game systems import the trigger window (through EventWindow), so a
// game system imported here could load before the classes it extends. Reach them through `game.abilityHelper` instead.

/** The text of the prompt in which a player deploying a leader chooses the cards to reveal to play using Plot */
export const PlotRevealPromptTitle = `Choose cards to reveal. Cards not revealed cannot be played with ${TextHelper.Plot}.`;

/** The title of the pause a player gets on deploying a leader when they have no card they can play using Plot */
export const PlotPauseTitle = `Pausing for ${TextHelper.Plot}`;

/**
 * The player who may play cards using Plot when a leader deploys: the leader's owner.
 * @param leaderDeployedEvent an {@link EventName.OnLeaderDeployed} event
 */
export function getPlotDeployingPlayer(leaderDeployedEvent: GameEvent): Player {
    const leader: Card = leaderDeployedEvent['card'];
    return leader.owner;
}

/**
 * Plot (SWU 7.5.19): when a player deploys a leader, they may play cards with Plot from their resources. Every card they
 * mean to play that way is revealed as the leader deploys; then each is played like any other triggered ability, one at a
 * time (the clarification on JTL Han Solo's deploy). A card they don't reveal can't be played using Plot off that deploy.
 *
 * Called once per triggered ability window, once its triggers are collected and before any of them resolves. For each
 * player who deployed a leader in the window's events, queues either:
 * - if they have Plot triggers in the window, a prompt to choose which of those cards to reveal, which removes the
 *   triggers of the cards they keep hidden and then reveals the chosen cards to their opponent; or
 * - otherwise a brief pause, so their opponent can't tell from how fast play goes on whether they had any card to
 *   play using Plot (see `PassDelayPrompt`).
 *
 * @param removeTriggers takes the given triggers out of the window, as though they had never triggered
 * @param onCardsRevealed told the cards a player reveals, as they reveal them
 * @returns true if any step was queued
 */
export function queuePlotRevealSteps(
    game: Game,
    triggeringEvents: GameEvent[],
    triggers: TriggeredAbilityContext[],
    removeTriggers: (triggers: TriggeredAbilityContext[]) => void,
    onCardsRevealed: (cards: Card[]) => void
): boolean {
    const deployingPlayers = new Set(
        triggeringEvents
            .filter((event) => event.name === EventName.OnLeaderDeployed && event.isResolved)
            .map((event) => getPlotDeployingPlayer(event))
    );

    for (const player of deployingPlayers) {
        const plotTriggers = triggers.filter((trigger) => trigger.ability.isPlotAbility() && trigger.player === player);

        if (plotTriggers.length > 0) {
            queueRevealPrompt(game, player, plotTriggers, removeTriggers, onCardsRevealed);
        } else {
            game.promptForPassDelay(player, { source: TextHelper.Plot, activePromptTitle: PlotPauseTitle });
        }
    }

    return deployingPlayers.size > 0;
}

function queueRevealPrompt(
    game: Game,
    player: Player,
    plotTriggers: TriggeredAbilityContext[],
    removeTriggers: (triggers: TriggeredAbilityContext[]) => void,
    onCardsRevealed: (cards: Card[]) => void
) {
    // in the order the window lists their triggers, which the player is offered the revealed cards to play in afterwards
    const plotCards = Array.from(new Set(plotTriggers.map((trigger) => trigger.source)));
    const source = new OngoingEffectSource(game, TextHelper.Plot);

    game.promptDisplayCardsForSelection(player, {
        source,
        promptTitle: `Reveal Cards for ${TextHelper.Plot}`,
        activePromptTitle: PlotRevealPromptTitle,

        // the same as for the pause, so the opponent can't tell the two apart
        waitingPromptTitle: DefaultWaitingPromptTitle,

        displayCards: plotCards,
        maxCards: plotCards.length,
        canChooseFewer: true,
        alwaysConfirmSelection: true,
        selectedCardsButtonText: 'Reveal',
        noSelectedCardsButtonText: 'Reveal None',
        selectAllButtonText: 'Reveal All',
        selectedCardsHandler: (revealedCards) => {
            removeTriggers(plotTriggers.filter((trigger) => !revealedCards.includes(trigger.source)));

            if (revealedCards.length > 0) {
                onCardsRevealed(revealedCards);
                revealToOpponent(game, player, revealedCards, source);
            }
        }
    });
}

function revealToOpponent(game: Game, player: Player, cards: Card[], source: OngoingEffectSource) {
    game.addMessage(`{0} reveals {1} to play using ${TextHelper.Plot}`, player, cards);

    game.abilityHelper.immediateEffects.reveal({
        promptedPlayer: RelativePlayer.Opponent,
        useDisplayPrompt: true,
        promptTitle: `Cards Revealed for ${TextHelper.Plot}`,
        activePromptTitle: `Your opponent has revealed cards with the ${TextHelper.Plot} keyword. They may now choose to play these cards using ${TextHelper.Plot}.`
    }).resolve(cards, new AbilityContext({ game, player, source }));
}

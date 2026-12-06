import { v1 as uuid } from 'uuid';
import type { Player } from '../../Player';
import { BaseStep } from '../BaseStep';
import { Contract } from '../../utils/Contract';
import type { IPlayerPromptStateProperties } from '../../PlayerPromptState';
import { Helpers } from '../../utils/Helpers';
import type { IButton } from '../PromptInterfaces';
import type { Game } from '../../Game';
import type { AllPlayerPrompt } from './AllPlayerPrompt';

/** What a player is shown while a prompt waits on their opponent, unless the prompt says otherwise */
export const DefaultWaitingPromptTitle = 'Waiting for opponent';

export abstract class UiPrompt extends BaseStep {
    public readonly uuid = uuid();

    private readonly resetActionTimerOnComplete: boolean;

    private previousPrompt?: UiPrompt;
    private completed = false;
    private firstContinue = true;

    private playersActiveForPrompt: Player[] = [];

    // indicates that the player just became active for this prompt
    // this is passed to the FE for the sake of being able to inform the player by e.g. making a sound
    private playerIsNewlyActive = new Map<Player, boolean>();

    public constructor(game: Game, resetActionTimerOnComplete = false) {
        super(game);

        this.resetActionTimerOnComplete = resetActionTimerOnComplete;

        this.clearPrompts();
    }

    public abstract menuCommand(player: Player, arg: string, uuid: string): boolean;

    public abstract activePromptInternal(player: Player): IPlayerPromptStateProperties;

    public activePrompt(player: Player): IPlayerPromptStateProperties {
        return {
            playerIsNewlyActive: this.playerIsNewlyActive.get(player) || false,
            ...this.activePromptInternal(player)
        };
    }

    public override continue(): boolean {
        if (this.firstContinue) {
            this.previousPrompt = this.game.getCurrentOpenPrompt();
            this.game.setCurrentOpenPrompt(this);

            for (const player of this.game.getPlayers()) {
                this.playerIsNewlyActive.set(player, !player.activeForPreviousPrompt);
            }
        } else {
            for (const player of this.game.getPlayers()) {
                this.playerIsNewlyActive.set(player, false);
            }
        }

        const completed = this.isComplete();

        if (completed) {
            this.clearPrompts();
        } else {
            this.setPrompt();
        }

        this.firstContinue = false;

        return completed;
    }

    public isComplete(): boolean {
        return this.completed;
    }

    public complete(): void {
        this.completed = true;

        if (this.resetActionTimerOnComplete) {
            for (const player of this.playersActiveForPrompt) {
                this.stopPlayerActionTimer(player);
            }
        }

        this.game.setCurrentOpenPrompt(this.previousPrompt);

        // if this is an opponent reveal new info prompt, require confirmation to undo for the active player
        this.setRollbackConfirmation(this.playersActiveForPrompt);
    }

    protected setRollbackConfirmation(playersActiveForPrompt: Player[]) {
        for (const player of playersActiveForPrompt) {
            if (this.game.actionPhaseActivePlayer && this.game.actionPhaseActivePlayer !== player && this.isOpponentRevealNewInfoPrompt()) {
                this.game.snapshotManager.setRequiresConfirmationToRollbackCurrentSnapshot(this.game.actionPhaseActivePlayer.id);
            }
        }
    }

    public override onMenuCommand(player: Player, arg: string, uuid: string, method: string): boolean {
        this.checkPlayerAndUuid(player, uuid);
        return this.menuCommand(player, arg, uuid);
    }

    /** The prompt shown to `player` while this prompt is not waiting on them. */
    public waitingPrompt(player: Player) {
        return { menuTitle: DefaultWaitingPromptTitle };
    }

    public setPrompt(): void {
        for (const player of this.game.getPlayers()) {
            if (this.activeCondition(player)) {
                this.playersActiveForPrompt.push(player);

                if (!this.actionTimerRuns(player)) {
                    this.stopPlayerActionTimer(player);
                } else if ((this.firstContinue && !player.activeForPreviousPrompt) || !player.actionTimer.isRunning) {
                    this.startPlayerActionTimer(player);
                }

                player.activeForPreviousPrompt = true;
                player.setPrompt(this.addButtonDefaultsToPrompt(this.activePrompt(player)));
            } else {
                player.activeForPreviousPrompt = false;
                player.setPrompt(this.waitingPrompt(player));
                this.stopPlayerActionTimer(player);
            }
        }

        this.highlightSelectableCards();
    }

    public startPlayerActionTimer(player: Player) {
        // A game that has ended is not timed, even if the players play on. Whether it has ended is part of the game state,
        // so if a rollback takes it back before its end, the next prompt starts the timers again. A game the lobby is done
        // with is not timed either, even if it is still setting up.
        if (this.game.isEnded || this.game.isDisposed) {
            return;
        }

        // if the player's timer was paused instead of stop, do a resume so we don't reset their timer
        if (player.actionTimer.isPaused) {
            player.actionTimer.resume();
        } else {
            player.actionTimer.start();
        }
    }

    public stopPlayerActionTimer(player: Player) {
        player.actionTimer.stop();
    }

    public isAllPlayerPrompt(): this is AllPlayerPrompt {
        return false;
    }

    /**
     * Whether `player` has made a choice in this prompt that their opponent has been shown while the prompt is still open.
     * Rolling back undoes that choice, so in a game where undo needs approval, `player` must then ask their opponent.
     */
    public hasShownChoiceToOpponent(player: Player): boolean {
        return false;
    }

    /**
     * Whether the action timer of `player`, who is active for this prompt, is counting down. While this is false their
     * timer is stopped, and it starts with a full turn time once it is true again.
     */
    protected actionTimerRuns(player: Player): boolean {
        return true;
    }

    protected isOpponentRevealNewInfoPrompt(): boolean {
        return true;
    }

    protected highlightSelectableCards() {
        for (const player of this.game.getPlayers()) {
            player.setSelectableCards([]);
        }
    }

    public activeCondition(player: Player): boolean {
        return true;
    }

    /** Not used for card clicks since either player can always click on cards */
    protected checkPlayerAndUuid(player: Player, uuid: string) {
        Contract.assertTrue(this.activeCondition(player), `Player ${player.name} is not active for this prompt`);
        Contract.assertEqual(uuid, this.uuid);
    }

    /** Fills in the `command` and prompt `uuid` each button sends back when clicked. */
    protected addButtonDefaultsToPrompt(original?: IPlayerPromptStateProperties) {
        Contract.assertNotNullLike(original);

        const newPrompt = { ...original };

        this.addDefaultsToButtons(newPrompt.buttons);
        this.addDefaultsToButtons(newPrompt.perCardButtons);

        return newPrompt;
    }

    private addDefaultsToButtons(buttons?: IButton[]) {
        for (const button of Helpers.asArray(buttons)) {
            button.command = button.command || 'menuButton';
            (button as any).uuid = this.uuid;
        }
    }

    private clearPrompts(): void {
        for (const player of this.game.getPlayers()) {
            player.cancelPrompt();
        }
    }
}

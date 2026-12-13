import { Helpers } from '../../utils/Helpers';
import type { Game } from '../../Game';
import { Phase, PhaseInitializeMode } from './Phase';
import { SimpleStep } from '../SimpleStep';
import { ResourcePrompt } from '../prompts/ResourcePrompt';
import { MulliganPrompt } from '../prompts/MulliganPrompt';
import { InitiativeChoiceReason, PhaseName, SnapshotType } from '../../Constants';
import { Contract } from '../../utils/Contract';
import { PromptType } from '../PromptInterfaces';
import type { SnapshotManager } from '../../snapshot/SnapshotManager';
import { SnapshotTimepoint } from '../../snapshot/SnapshotInterfaces';
import type { IStep } from '../IStep';
import { TriggerHandlingMode } from '../../event/EventWindow';
import { DrawSystem } from '../../../gameSystems/DrawSystem';
import type { Player } from '../../Player';
import { ShuffleDeckSystem } from '../../../gameSystems/ShuffleDeckSystem';

export class SetupPhase extends Phase {
    public constructor(game: Game, snapshotManager: SnapshotManager, initializeMode: PhaseInitializeMode = PhaseInitializeMode.Normal) {
        super(game, PhaseName.Setup, snapshotManager);

        const setupStep: IStep[] = [];
        if (initializeMode !== PhaseInitializeMode.RollbackToWithinPhase) {
            setupStep.push(
                new SimpleStep(game, () => this.chooseFirstPlayer(), 'chooseFirstPlayer'),
                new SimpleStep(game, () => this.drawStartingHands(), 'drawStartingHands'),
                new SimpleStep(game, () => this.takeSnapshot(SnapshotTimepoint.Mulligan), 'takeSnapshotBeforeMulligan'),
            );
        }

        const mulliganStep: IStep[] = [];
        if (initializeMode !== PhaseInitializeMode.RollbackToWithinPhase || snapshotManager.currentSnapshottedTimepointType === SnapshotTimepoint.Mulligan) {
            mulliganStep.push(
                // the player with the initiative decides first; their opponent may wait to see what they chose
                new MulliganPrompt(game, { initiativePlayerChoosesFirst: true }),
                new SimpleStep(game, () => this.takeSnapshot(SnapshotTimepoint.SetupResource), 'takeSnapshotBeforeResource'),
            );
        }

        this.initialise(
            [
                ...setupStep,
                ...mulliganStep,
                // the rules give the setup's resource step no order, so both players choose at once, both on the clock
                new ResourcePrompt(game, 2, { resetActionTimerOnComplete: true })
            ],
            initializeMode
        );
    }

    private takeSnapshot(timepoint: SnapshotTimepoint.Mulligan | SnapshotTimepoint.SetupResource) {
        this.snapshotManager.moveToNextTimepoint(timepoint);
        this.game.getPlayers().forEach((player) => {
            this.snapshotManager.takeSnapshot({
                type: SnapshotType.Action,
                playerId: player.id
            });
        });
    }

    private chooseFirstPlayer() {
        const preset = this.game.presetInitiativeChooser;

        // the player the previous game gives the choice to chooses, or else the winner of a coin flip
        const chooser: Player = preset
            ? this.game.getPlayerById(preset.playerId)
            : Helpers.randomItem(this.game.getPlayers(), this.game.randomGenerator);
        this.game.initiativeChooser = chooser;

        this.game.promptWithHandlerMenu(chooser, {
            promptType: PromptType.Initiative,
            activePromptTitle: SetupPhase.initiativePromptTitle(preset?.reason),
            source: 'choose initiative player',
            choices: ['Yourself', 'Opponent'],
            resetActionTimerOnComplete: true,
            handlers: [
                () => {
                    this.game.initiativePlayer = chooser;
                },
                () => {
                    this.game.initiativePlayer = chooser.opponent;
                }
            ]
        });
    }

    /** What the player who chooses who starts with initiative is told, for why they choose it (none: they won the flip). */
    private static initiativePromptTitle(reason: InitiativeChoiceReason | undefined): string {
        switch (reason) {
            case undefined:
                return 'You won the flip. Choose the player to start with initiative:';
            case InitiativeChoiceReason.LostPreviousGame:
                return 'You lost the previous game. Choose the player to start with initiative:';
            case InitiativeChoiceReason.ChoseForDrawnGame:
                return 'The previous game was a draw. Choose the player to start with initiative:';
            default:
                Contract.fail(`Unknown initiative choice reason: ${reason}`);
        }
    }

    private drawStartingHands() {
        for (const player of this.game.getPlayers()) {
            this.game.addMessage('{0} is shuffling their deck', player);
            new ShuffleDeckSystem({ target: player })
                .resolve(
                    player,
                    this.game.getFrameworkContext(player),
                    TriggerHandlingMode.ResolvesTriggers
                );

            this.game.addMessage('{0} draws {1} cards in their starting hand', player, player.getStartingHandSize());
            new DrawSystem({ amount: player.getStartingHandSize() })
                .resolve(
                    player,
                    this.game.getFrameworkContext(player),
                    TriggerHandlingMode.ResolvesTriggers
                );
        }
    }
}

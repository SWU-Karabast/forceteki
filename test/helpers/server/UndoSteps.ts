import { QuickUndoAvailableState } from '../../../server/game/core/snapshot/SnapshotInterfaces';
import type { UndoMode } from '../../../server/game/core/snapshot/SnapshotManager';
import type { ICommandRejection } from '../../../server/gamenode/SocketCommands';
import { CommandRejectionReason, GameCommand } from '../../../server/gamenode/SocketCommands';
import type { IScriptedGame, ServerTestHarness } from './ServerTestHarness';
import type { TestClient } from './TestClient';

/** What a client is sent when the server refuses its undo. */
export const undoRefused: ICommandRejection = { command: GameCommand.RollbackToSnapshot, reason: CommandRejectionReason.NotAllowed };

/**
 * A game in `undoMode` on a board at player1's action, with units each player can play: two Battlefield Marines in
 * player1's hand and two Wampas in player2's, with resources to spare.
 */
export async function unitsInHandGameAsync(harness: ServerTestHarness, undoMode: UndoMode): Promise<IScriptedGame> {
    return await harness.startScriptedGameAsync({
        phase: 'action',
        player1: { hand: ['battlefield-marine', 'battlefield-marine'], resources: 20 },
        player2: { hand: ['wampa', 'wampa'], resources: 20 },
    }, { undoMode });
}

/**
 * In a request-mode game, plays a Battlefield Marine from `player`'s hand, uses their free undo on it, and plays it again,
 * so that their next undo is a request; returns with that request not yet made. Throws if it is not a request by then.
 */
export async function spendFreeUndoAsync(player: TestClient): Promise<void> {
    await player.playFromHandAsync('Battlefield Marine');
    await player.quickUndoAsync();
    await player.playFromHandAsync('Battlefield Marine');
    const offered = player.availableUndo?.quickSnapshotAvailable;
    if (offered !== QuickUndoAvailableState.RequestUndoAvailable) {
        throw new Error(`spendFreeUndoAsync: user ${player.id}'s next undo is ${offered}, not a request`);
    }
}

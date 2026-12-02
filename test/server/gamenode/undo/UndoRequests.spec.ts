import { UndoRequestAnswer } from '../../../../server/game/core/Constants';
import { QuickUndoAvailableState } from '../../../../server/game/core/snapshot/SnapshotInterfaces';
import { UndoMode } from '../../../../server/game/core/snapshot/SnapshotManager';
import { serverIntegration } from '../../../helpers/server/ServerIntegrationHelper';
import type { ServerTestHarness } from '../../../helpers/server/ServerTestHarness';
import type { TestClient } from '../../../helpers/server/TestClient';

/** A request-mode game at player1's action, with a unit in hand they can play. */
async function requestModeGameAsync(harness: ServerTestHarness) {
    return await harness.startScriptedGameAsync({
        phase: 'action',
        player1: { hand: ['battlefield-marine'], resources: 10 },
        player2: { hand: ['wampa'], resources: 3 },
    }, { undoMode: UndoMode.Request });
}

/** Plays the Battlefield Marine from `player`'s hand. */
async function playMarineAsync(player: TestClient): Promise<void> {
    const marine = player.hand.find((card) => card.name === 'Battlefield Marine');
    expect(marine).withContext('Battlefield Marine in hand')
        .toBeDefined();
    await player.clickCardAsync(marine.uuid);
}

/**
 * Undo requests through the server in request mode (the undo area's rows U4 to U10): a player's free undo, the request
 * once it is used, and what each player is shown and asked. Which rollbacks the engine says need approval is
 * `test/scenarios/undo`'s.
 */
describe('Undo requests', function () {
    serverIntegration(function (contextRef) {
        it('roll a player\'s first undo that needs no approval back at once', async function () {
            const { player1, player2 } = await requestModeGameAsync(contextRef.harness);
            await playMarineAsync(player1);
            expect(player1.hand.map((card) => card.name)).not.toContain('Battlefield Marine');

            await player1.quickUndoAsync();

            expect(player1.hand.map((card) => card.name)).toContain('Battlefield Marine');
            expect(player2.gameChat.map((entry) => entry.text)).not.toContain(`${player1.username} has requested to undo`);
            expect(player2.gameChat.map((entry) => entry.text)).toContain(`${player1.username} has rolled back to their previous action`);
        });

        it('ask the opponent once the free undo is used, and roll back when they allow it', async function () {
            const { player1, player2 } = await requestModeGameAsync(contextRef.harness);
            await playMarineAsync(player1);
            await player1.quickUndoAsync();
            await playMarineAsync(player1);

            await player1.quickUndoAsync();

            expect(player2.gameChat.map((entry) => entry.text)).toContain(`${player1.username} has requested to undo`);
            expect(player2.prompt.menuTitle).toBe('Your opponent would like to undo their previous action');
            expect(player1.availableUndo?.quickSnapshotAvailable).toBe(QuickUndoAvailableState.WaitingForConfirmation);

            await player2.answerUndoRequestAsync(UndoRequestAnswer.Allow);

            expect(player1.hand.map((card) => card.name)).toContain('Battlefield Marine');
        });
    });
});

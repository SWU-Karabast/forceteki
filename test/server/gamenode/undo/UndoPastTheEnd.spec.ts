import { GamesToWinMode, UndoRequestAnswer } from '../../../../server/game/core/Constants';
import { QuickUndoAvailableState } from '../../../../server/game/core/snapshot/SnapshotInterfaces';
import { UndoMode } from '../../../../server/game/core/snapshot/SnapshotManager';
import { CommandRejectionReason, GameCommand } from '../../../../server/gamenode/SocketCommands';
import { serverIntegration } from '../../../helpers/server/ServerIntegrationHelper';
import type { ServerTestHarness } from '../../../helpers/server/ServerTestHarness';
import type { TestClient } from '../../../helpers/server/TestClient';

/** The game chat as `client` has been sent it, as text. */
function chatOf(client: TestClient): string[] {
    return client.gameChat.map((entry) => entry.text);
}

/**
 * A request-mode game on a board at player1's action in which player1 has spent their free undo on a Battlefield Marine
 * and played it again, so that their next undo is a request.
 */
async function gameWithRequestToMakeAsync(harness: ServerTestHarness) {
    const game = await harness.startScriptedGameAsync({
        phase: 'action',
        player1: { hand: ['battlefield-marine'], resources: 20 },
        player2: { hand: ['wampa'], resources: 20 },
    }, { undoMode: UndoMode.Request });
    const marine = () => game.player1.cardNamed('Battlefield Marine').uuid;
    await game.player1.clickCardAsync(marine());
    await game.player1.quickUndoAsync();
    await game.player1.clickCardAsync(marine());
    return game;
}

/**
 * Undo after a game has ended (the undo area's rows U13 and U14, and U15's game over): a game ended by its rules can be
 * taken back past its end, and one ended by a concession cannot. A player leaving or running out of time is the game-timer area's (`TimedGames`),
 * and the timers after an undo past the end are its row T11. Best of three is the best-of-three area's.
 */
describe('Undo past the end of a game', function () {
    serverIntegration(function (contextRef) {
        it('takes a best-of-one game back past a base-damage win, and the players are shown no winner', async function () {
            const { harness } = contextRef;
            // a Wampa's attack defeats a 30-HP base with 26 damage on it
            const { player1, player2 } = await harness.startScriptedGameAsync({
                phase: 'action',
                player1: { groundArena: ['wampa'] },
                player2: { base: { card: 'kestro-city', damage: 26 } },
            }, { undoMode: UndoMode.Request });
            await player1.clickCardAsync(player1.cardNamed('Wampa').uuid);
            await player1.clickCardAsync(player1.cardNamed('Kestro City', player2).uuid);
            for (const client of [player1, player2]) {
                expect(client.gameState.winners).withContext(client.id)
                    .toEqual([player1.username]);
                expect(client.lobbyState.winHistory.lastWinnerId).withContext(client.id)
                    .toBe(player1.id);
            }

            // an undo past the end of the game needs the opponent's approval
            await player1.quickUndoAsync();
            await player2.answerUndoRequestAsync(UndoRequestAnswer.Allow);

            for (const client of [player1, player2]) {
                expect(client.gameState.winners).withContext(client.id)
                    .toEqual([]);
                expect(client.lobbyState.winHistory).withContext(client.id)
                    .toEqual({ gamesToWinMode: GamesToWinMode.BestOfOne });
            }
            expect(chatOf(player2)).toContain(`${player1.username} has rolled back to their previous action`);
            expect(player1.prompt.menuTitle).withContext('the game goes on, at the attack undone')
                .toBe('Choose an action');
        });

        describe('after a concession', function () {
            it('shows no undo, and refuses one without making a request', async function () {
                const { player1, player2 } = await gameWithRequestToMakeAsync(contextRef.harness);

                await player2.concedeAsync();

                for (const client of [player1, player2]) {
                    expect(client.availableUndo).withContext(client.id)
                        .toEqual({ quickSnapshotAvailable: QuickUndoAvailableState.NoSnapshotAvailable });
                }
                const [playerEvents, opponentEvents] = [player1.receivedEvents().length, player2.receivedEvents().length];

                await player1.quickUndoAsync();

                expect(player1.rejections).toEqual([{ command: GameCommand.RollbackToSnapshot, reason: CommandRejectionReason.NotAllowed }]);
                expect(player1.receivedEvents().length).withContext('the player is sent only the refusal')
                    .toBe(playerEvents + 1);
                expect(player2.receivedEvents().length).withContext('the opponent is sent nothing, so no request is made')
                    .toBe(opponentEvents);
            });

            it('cannot allow a request that was open when the game ended', async function () {
                const { player1, player2 } = await gameWithRequestToMakeAsync(contextRef.harness);
                await player1.quickUndoAsync();
                expect(player2.prompt.buttons.map((button) => button.text)).toContain(UndoRequestAnswer.Allow);

                await player2.concedeAsync();
                await player2.answerUndoRequestAsync(UndoRequestAnswer.Allow);

                expect(chatOf(player1)).toContain('The game has ended, so the undo request can no longer be allowed');
                expect(player1.gameState.winners).withContext('the game stays over')
                    .toEqual([player1.username]);
                expect(player2.unitsInPlayOf(player1)).withContext('nothing taken back')
                    .toEqual(['Battlefield Marine']);
            });
        });
    });
});

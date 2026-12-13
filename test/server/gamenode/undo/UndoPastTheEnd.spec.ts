import { GamesToWinMode, PhaseName, RematchMode, UndoRequestAnswer } from '../../../../server/game/core/Constants';
import { QuickUndoAvailableState } from '../../../../server/game/core/snapshot/SnapshotInterfaces';
import { UndoMode } from '../../../../server/game/core/snapshot/SnapshotManager';
import { Bo3SetEndedReason, ScriptedSetGameResult } from '../../../../server/gamenode/Lobby';
import { CommandRejectionReason, LobbyCommand } from '../../../../server/gamenode/SocketCommands';
import { serverIntegration } from '../../../helpers/server/ServerIntegrationHelper';
import type { ServerTestHarness } from '../../../helpers/server/ServerTestHarness';
import { spendFreeUndoAsync, undoRefused, unitsInHandGameAsync } from '../../../helpers/server/UndoSteps';

/**
 * A request-mode game on a board at player1's action in which player1 has spent their free undo on a Battlefield Marine
 * and played it again, so that their next undo is a request.
 */
async function gameWithRequestToMakeAsync(harness: ServerTestHarness) {
    const game = await unitsInHandGameAsync(harness, UndoMode.Request);
    await spendFreeUndoAsync(game.player1);
    return game;
}

/**
 * A timed set's game in request mode, the set's first or the one after `earlierSetGames`, that player1 has just won: their
 * Wampa's attack defeats player2's 30-HP base with 26 damage on it.
 */
async function setGameWonOnBaseDamageAsync(harness: ServerTestHarness, earlierSetGames: ScriptedSetGameResult[] = []) {
    const { player1, player2 } = await harness.startScriptedGameAsync({
        phase: 'action',
        player1: { groundArena: ['wampa'] },
        player2: { base: { card: 'kestro-city', damage: 26 } },
    }, { undoMode: UndoMode.Request, gamesToWinMode: GamesToWinMode.BestOfThree, actionTimers: true, earlierSetGames });
    await player1.clickCardAsync(player1.cardNamed('Wampa').uuid);
    await player1.clickCardAsync(player1.cardNamed('Kestro City', player2).uuid);
    return { player1, player2 };
}

/**
 * Undo after a game has ended (the undo area's rows U13 and U14, and U15's game over): a game ended by its rules can be
 * taken back past its end, and one ended by a concession cannot. A player leaving or running out of time is the game-timer area's (`TimedGames`),
 * and the timers after an undo past the end are its row T11. A best-of-three set's game taken back past its end is the
 * best-of-three area's row S17, here too.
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
            expect(player2.gameChatLines).toContain(`${player1.username} has rolled back to their previous action`);
            expect(player1.prompt.menuTitle).withContext('the game goes on, at the attack undone')
                .toBe('Choose an action');
        });

        it('withdraws a rematch asked for after the game\'s end, as the game goes on', async function () {
            const { harness } = contextRef;
            const { player1, player2 } = await harness.startScriptedGameAsync({
                phase: 'action',
                player1: { groundArena: ['wampa'] },
                player2: { base: { card: 'kestro-city', damage: 26 } },
            }, { undoMode: UndoMode.Request });
            await player1.clickCardAsync(player1.cardNamed('Wampa').uuid);
            await player1.clickCardAsync(player1.cardNamed('Kestro City', player2).uuid);
            await player2.requestRematchAsync(RematchMode.Regular);

            await player1.quickUndoAsync();
            await player2.answerUndoRequestAsync(UndoRequestAnswer.Allow);

            for (const client of [player1, player2]) {
                expect(client.lobbyState.rematchRequest).withContext(client.id)
                    .toBeNull();
            }
        });

        describe('after a concession', function () {
            it('shows no undo, to the start of a phase included, and refuses one without making a request', async function () {
                const { player1, player2 } = await gameWithRequestToMakeAsync(contextRef.harness);

                await player2.concedeAsync();

                for (const client of [player1, player2]) {
                    expect(client.availableUndo).withContext(client.id)
                        .toEqual({
                            quickSnapshotAvailable: QuickUndoAvailableState.NoSnapshotAvailable,
                            phaseSnapshotsAvailable: {
                                action: QuickUndoAvailableState.NoSnapshotAvailable,
                                regroup: QuickUndoAvailableState.NoSnapshotAvailable,
                            },
                        });
                }
                const [playerEvents, opponentEvents] = [player1.receivedEvents().length, player2.receivedEvents().length];

                await player1.quickUndoAsync();
                await player1.phaseUndoAsync(PhaseName.Action);

                expect(player1.rejections).toEqual([undoRefused, undoRefused]);
                expect(player1.receivedEvents().length).withContext('the player is sent only the refusals')
                    .toBe(playerEvents + 2);
                expect(player2.receivedEvents().length).withContext('the opponent is sent nothing, so no request is made')
                    .toBe(opponentEvents);
            });

            it('cannot allow a request that was open when the game ended', async function () {
                const { player1, player2 } = await gameWithRequestToMakeAsync(contextRef.harness);
                await player1.quickUndoAsync();
                expect(player2.prompt.buttons.map((button) => button.text)).toContain(UndoRequestAnswer.Allow);

                await player2.concedeAsync();
                await player2.answerUndoRequestAsync(UndoRequestAnswer.Allow);

                expect(player1.gameChatLines).toContain('The game has ended, so the undo request can no longer be allowed');
                expect(player1.gameState.winners).withContext('the game stays over')
                    .toEqual([player1.username]);
                expect(player2.unitsInPlayOf(player1)).withContext('nothing taken back')
                    .toEqual(['Battlefield Marine']);
            });
        });
    });

    describe('of a best-of-three set\'s game', function () {
        serverIntegration(function (contextRef) {
            it('takes it back past a base-damage win: its result leaves the score, the transition timer stops and confirmations are cleared', async function () {
                const { harness } = contextRef;
                const { player1, player2 } = await setGameWonOnBaseDamageAsync(harness);
                await player2.proceedToNextBo3GameAsync();
                expect(player1.setHistory.winsPerPlayer[player1.id]).withContext('the game won')
                    .toBe(1);
                expect(player2.lobbyState.hasConfirmedNextGame).withContext('going on confirmed')
                    .toBeTrue();

                await player1.quickUndoAsync();
                await player2.answerUndoRequestAsync(UndoRequestAnswer.Allow);

                for (const client of [player1, player2]) {
                    expect(client.gameState.winners).withContext(client.id)
                        .toEqual([]);
                    expect(client.setHistory).withContext(client.id)
                        .toEqual({
                            gamesToWinMode: GamesToWinMode.BestOfThree,
                            currentGameNumber: 1,
                            winsPerPlayer: { [player1.id]: 0, [player2.id]: 0 },
                            playerNames: { [player1.id]: player1.username, [player2.id]: player2.username },
                        });
                }
                expect(player2.lobbyState.hasConfirmedNextGame).withContext('the confirmation cleared')
                    .toBeFalse();

                await harness.clock.advanceAsync(30_000);

                expect(player1.lobbyChatLines).not.toContain('Time expired. Proceeding to game 2.');
                expect(player1.setHistory.currentGameNumber).toBe(1);
                expect(player1.prompt.menuTitle).withContext('the game goes on, at the attack undone')
                    .toBe('Choose an action');
            });

            it('takes back a game that won the set: the set goes on, its result and the game\'s win taken out of it', async function () {
                const { player1, player2 } = await setGameWonOnBaseDamageAsync(contextRef.harness, [ScriptedSetGameResult.Player1Won]);
                expect(player1.setHistory.setEndResult).withContext('the set won')
                    .toEqual({ endedReason: Bo3SetEndedReason.WonTwoGames });

                await player1.quickUndoAsync();
                await player2.answerUndoRequestAsync(UndoRequestAnswer.Allow);

                for (const client of [player1, player2]) {
                    expect(client.setHistory).withContext(client.id)
                        .toEqual({
                            gamesToWinMode: GamesToWinMode.BestOfThree,
                            currentGameNumber: 2,
                            winsPerPlayer: { [player1.id]: 1, [player2.id]: 0 },
                            playerNames: { [player1.id]: player1.username, [player2.id]: player2.username },
                        });
                }
                expect(player1.prompt.menuTitle).withContext('the game goes on, at the attack undone')
                    .toBe('Choose an action');
            });

            it('plays the game on after the undo: going on to the next game is refused, and conceding the set concedes it', async function () {
                const { player1, player2 } = await setGameWonOnBaseDamageAsync(contextRef.harness);
                await player1.quickUndoAsync();
                await player2.answerUndoRequestAsync(UndoRequestAnswer.Allow);

                await player2.proceedToNextBo3GameAsync();

                expect(player2.rejections).toEqual([{ command: LobbyCommand.ProceedToNextBo3Game, reason: CommandRejectionReason.NotAllowed }]);

                await player2.concedeBo3Async();

                for (const client of [player1, player2]) {
                    expect(client.gameState.winners).withContext(client.id)
                        .toEqual([player1.username]);
                    expect(client.setHistory.setEndResult).withContext(client.id)
                        .toEqual({ endedReason: Bo3SetEndedReason.Concede, concedingPlayerId: player2.id });
                }
            });
        }, { config: { actionTimersEnabled: true } });
    });
});

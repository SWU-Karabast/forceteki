import { PhaseName, RematchMode, SnapshotType, UndoRequestAnswer } from '../../../../server/game/core/Constants';
import { QuickUndoAvailableState } from '../../../../server/game/core/snapshot/SnapshotInterfaces';
import { UndoMode } from '../../../../server/game/core/snapshot/SnapshotManager';
import { GameCommand } from '../../../../server/gamenode/SocketCommands';
import { serverIntegration } from '../../../helpers/server/ServerIntegrationHelper';
import type { TestClient } from '../../../helpers/server/TestClient';
import { spendFreeUndoAsync, undoRefused, unitsInHandGameAsync } from '../../../helpers/server/UndoSteps';

/**
 * Undo requests through the server in request mode (the undo area's rows U4 to U10, U12, U15, U20 and U21): a player's
 * free undo, the request once it is used, the answer, the block, what each player is shown, and an undo the server
 * refuses (nothing to undo, a request already open, requests blocked, one naming the opponent, or one to an earlier
 * action or a bookmark; the game over is `UndoPastTheEnd`'s, and settings the game cannot use are
 * `protocol/CommandRejections`'). Which rollbacks the engine says need approval is `test/scenarios/undo`'s; this checks
 * one representative through the server.
 */
describe('Undo requests', function () {
    serverIntegration(function (contextRef) {
        describe('a player\'s free undo', function () {
            it('rolls their first undo that needs no approval back at once', async function () {
                const { player1, player2 } = await unitsInHandGameAsync(contextRef.harness, UndoMode.Request);
                await player1.playFromHandAsync('Battlefield Marine');

                await player1.quickUndoAsync();

                expect(player1.hand.map((card) => card.name)).toEqual(['Battlefield Marine', 'Battlefield Marine']);
                expect(player2.gameChatLines).toContain(`${player1.username} has rolled back to their previous action`);
                expect(player2.gameChatLines).not.toContain(`${player1.username} has requested to undo`);
            });

            it('is each player\'s own', async function () {
                const { player1, player2 } = await unitsInHandGameAsync(contextRef.harness, UndoMode.Request);
                await spendFreeUndoAsync(player1);
                await player2.playFromHandAsync('Wampa');

                await player2.quickUndoAsync();

                expect(player2.hand.map((card) => card.name)).toEqual(['Wampa', 'Wampa']);
                expect(player1.gameChatLines).toContain(`${player2.username} has rolled back to their previous action`);
                expect(player1.gameChatLines).not.toContain(`${player2.username} has requested to undo`);
            });

            it('comes back in each new game', async function () {
                const { harness } = contextRef;
                const { owner, guest } = await harness.startLiveGameAsync();
                // passing is an action the owner can always take; undoing it is their free undo
                await harness.playThroughSetupAsync(owner, guest, owner);
                await owner.clickButtonAsync('Pass');
                await owner.quickUndoAsync();
                expect(guest.gameChatLines).toContain(`${owner.username} has rolled back to their previous action`);
                await owner.clickButtonAsync('Pass');
                expect(owner.availableUndo?.quickSnapshotAvailable).withContext('the free undo is spent in this game')
                    .toBe(QuickUndoAvailableState.RequestUndoAvailable);
                await guest.concedeAsync();
                await guest.requestRematchAsync(RematchMode.Regular);
                await owner.rematchAsync();
                await owner.setReadyStatusAsync(true);
                await guest.setReadyStatusAsync(true);
                await owner.startGameAsync();

                await harness.playThroughSetupAsync(owner, guest, owner);
                await owner.clickButtonAsync('Pass');

                expect(owner.lobbyState.settings.requestUndo).withContext('the new game is in request mode too')
                    .toBeTrue();
                expect(owner.availableUndo?.quickSnapshotAvailable).toBe(QuickUndoAvailableState.FreeUndoAvailable);
                // and it is spent like the first game's
                await owner.quickUndoAsync();
                expect(guest.gameChatLines.filter((text) => text === `${owner.username} has rolled back to their previous action`).length).toBe(2);
                await owner.clickButtonAsync('Pass');
                expect(owner.availableUndo?.quickSnapshotAvailable).withContext('the new game\'s free undo spent')
                    .toBe(QuickUndoAvailableState.RequestUndoAvailable);
            });

            it('is neither used nor turned into a request by an undo with nothing to undo, which is refused', async function () {
                const { player1, player2 } = await unitsInHandGameAsync(contextRef.harness, UndoMode.Request);
                const eventsTo = (client: TestClient) => client.receivedEvents().length;
                expect(player1.availableUndo?.quickSnapshotAvailable).withContext('at the board\'s first action')
                    .toBe(QuickUndoAvailableState.NoSnapshotAvailable);
                const [playerEvents, opponentEvents] = [eventsTo(player1), eventsTo(player2)];

                await player1.quickUndoAsync();

                expect(player1.rejections).toEqual([undoRefused]);
                expect(eventsTo(player1)).withContext('the player is sent only the refusal')
                    .toBe(playerEvents + 1);
                expect(eventsTo(player2)).withContext('the opponent is sent nothing')
                    .toBe(opponentEvents);

                // the free undo is still there, and once it is spent there is again nothing to undo
                await spendFreeUndoAsync(player1);
                await player1.quickUndoAsync();
                await player2.answerUndoRequestAsync(UndoRequestAnswer.Allow);
                expect(player1.availableUndo?.quickSnapshotAvailable).withContext('back at the first action, the free undo spent')
                    .toBe(QuickUndoAvailableState.NoSnapshotAvailable);
                const opponentEventsOnceSpent = eventsTo(player2);

                await player1.quickUndoAsync();

                expect(player1.rejections).toEqual([undoRefused, undoRefused]);
                expect(eventsTo(player2)).withContext('the opponent is sent nothing, so no request is made')
                    .toBe(opponentEventsOnceSpent);
            });
        });

        describe('an undo the server refuses in any state, changing nothing', function () {
            it('goes back to an earlier action or a bookmark, which no client sends; the free undo stays unused', async function () {
                const { player1, player2 } = await unitsInHandGameAsync(contextRef.harness, UndoMode.Request);
                await player1.playFromHandAsync('Battlefield Marine');
                await player2.playFromHandAsync('Wampa');
                const [playerEvents, opponentEvents] = [player1.receivedEvents().length, player2.receivedEvents().length];

                await player1.sendGameMessageAsync(GameCommand.RollbackToSnapshot, { type: SnapshotType.Action, playerId: player1.id, actionOffset: -1 });
                await player1.sendGameMessageAsync(GameCommand.RollbackToSnapshot, { type: SnapshotType.Manual, playerId: player1.id, snapshotId: 0 });

                expect(player1.rejections).toEqual([undoRefused, undoRefused]);
                expect(player1.receivedEvents().length).withContext('the player is sent only the refusals')
                    .toBe(playerEvents + 2);
                expect(player2.receivedEvents().length).withContext('the opponent is sent nothing')
                    .toBe(opponentEvents);

                // the free undo is still there, for the player's next action
                await player1.playFromHandAsync('Battlefield Marine');
                await player1.quickUndoAsync();
                expect(player1.hand.map((card) => card.name)).toEqual(['Battlefield Marine']);
                expect(player2.unitsInPlayOf(player2)).withContext('the opponent\'s action stands')
                    .toEqual(['Wampa']);
                expect(player2.gameChatLines).toContain(`${player1.username} has rolled back to their previous action`);
                expect(player2.gameChatLines).not.toContain(`${player1.username} has requested to undo`);
            });

            it('names the opponent; the opponent\'s action stands, and the player\'s free undo stays unused', async function () {
                const { player1, player2 } = await unitsInHandGameAsync(contextRef.harness, UndoMode.Request);
                await player1.playFromHandAsync('Battlefield Marine');
                const opponentEvents = player1.receivedEvents().length;

                await player2.sendGameMessageAsync(GameCommand.RollbackToSnapshot, { type: SnapshotType.Quick, playerId: player1.id });

                expect(player2.rejections).toEqual([undoRefused]);
                expect(player1.receivedEvents().length).withContext('the opponent is sent nothing')
                    .toBe(opponentEvents);

                // the opponent's action stands, and the player's own free undo is still there
                await player2.playFromHandAsync('Wampa');
                expect(player2.unitsInPlayOf(player1)).toEqual(['Battlefield Marine']);
                await player2.quickUndoAsync();
                expect(player2.hand.map((card) => card.name)).toEqual(['Wampa', 'Wampa']);
                expect(player1.gameChatLines).toContain(`${player2.username} has rolled back to their previous action`);
                expect(player1.gameChatLines).not.toContain(`${player2.username} has requested to undo`);
            });
        });

        describe('the request', function () {
            it('is made even for a player\'s first undo, when the undo would take back what the opponent has seen', async function () {
                const { harness } = contextRef;
                const { owner, guest } = await harness.startLiveGameAsync();
                const { active, waiting } = await harness.playThroughSetupAsync(owner, guest);

                // an undo at the first action reaches back into the setup: both players' hands and resources
                await active.quickUndoAsync();

                expect(waiting.gameChatLines).toContain(`${active.username} has requested to undo`);
                expect(waiting.prompt.buttons.map((button) => button.text)).toEqual([UndoRequestAnswer.Allow, UndoRequestAnswer.Deny]);
            });

            it('is shown to both players: the chat line, the opponent\'s prompt, and the waiting', async function () {
                const { player1, player2 } = await unitsInHandGameAsync(contextRef.harness, UndoMode.Request);
                await spendFreeUndoAsync(player1);

                await player1.quickUndoAsync();

                expect(player2.gameChatLines).toContain(`${player1.username} has requested to undo`);
                expect(player2.prompt.menuTitle).toBe('Your opponent would like to undo their previous action');
                expect(player2.prompt.buttons.map((button) => button.text)).toEqual([UndoRequestAnswer.Allow, UndoRequestAnswer.Deny]);
                expect(player1.prompt.menuTitle).toBe('Waiting for opponent to decide whether to allow undo');
                expect(player1.prompt.buttons).toEqual([]);
                for (const client of [player1, player2]) {
                    expect(client.availableUndo?.quickSnapshotAvailable).withContext(client.id)
                        .toBe(QuickUndoAvailableState.WaitingForConfirmation);
                }
            });

            it('rolls the game back when the opponent allows it, as both players see it', async function () {
                const { player1, player2 } = await unitsInHandGameAsync(contextRef.harness, UndoMode.Request);
                await spendFreeUndoAsync(player1);
                await player1.quickUndoAsync();

                await player2.answerUndoRequestAsync(UndoRequestAnswer.Allow);

                expect(player1.hand.map((card) => card.name)).toEqual(['Battlefield Marine', 'Battlefield Marine']);
                expect(player2.unitsInPlayOf(player1)).toEqual([]);
                expect(player2.gameChatLines).toContain(`${player1.username} has rolled back to their previous action`);
                expect(player1.prompt.menuTitle).withContext('back at the action undone')
                    .toBe('Choose an action');
            });

            it('changes nothing but the chat when the opponent denies it', async function () {
                const { player1, player2 } = await unitsInHandGameAsync(contextRef.harness, UndoMode.Request);
                await spendFreeUndoAsync(player1);
                await player1.quickUndoAsync();

                await player2.answerUndoRequestAsync(UndoRequestAnswer.Deny);

                expect(player1.hand.map((card) => card.name)).toEqual(['Battlefield Marine']);
                expect(player2.unitsInPlayOf(player1)).toEqual(['Battlefield Marine']);
                expect(player1.gameChatLines).toContain(`${player2.username} has denied the undo request`);
                expect(player2.prompt.menuTitle).withContext('back to the opponent\'s action')
                    .toBe('Choose an action');
                expect(player1.availableUndo?.quickSnapshotAvailable).withContext('free to ask again')
                    .toBe(QuickUndoAvailableState.RequestUndoAvailable);
            });

            it('is made for an undo to the start of a phase ("Advanced Undo"), even as the player\'s first undo, and rolls back once allowed', async function () {
                const { player1, player2 } = await unitsInHandGameAsync(contextRef.harness, UndoMode.Request);
                await player1.playFromHandAsync('Battlefield Marine');
                await player2.playFromHandAsync('Wampa');

                await player1.phaseUndoAsync(PhaseName.Action);

                expect(player2.gameChatLines).toContain(`${player1.username} has requested to undo`);
                expect(player2.prompt.menuTitle).toBe('Your opponent would like to undo to the start of the action phase (round 1)');

                await player2.answerUndoRequestAsync(UndoRequestAnswer.Allow);

                expect(player1.hand.map((card) => card.name)).toEqual(['Battlefield Marine', 'Battlefield Marine']);
                expect(player2.hand.map((card) => card.name)).toEqual(['Wampa', 'Wampa']);
                expect(player2.gameChatLines).toContain(`${player1.username} has rolled back to the start of the action phase (round 1)`);
            });

            it('is the only one open: another request while it is open is refused, and the opponent is asked once', async function () {
                const { player1, player2 } = await unitsInHandGameAsync(contextRef.harness, UndoMode.Request);
                await spendFreeUndoAsync(player1);
                await player1.quickUndoAsync();
                const [playerEvents, opponentEvents] = [player1.receivedEvents().length, player2.receivedEvents().length];

                await player1.quickUndoAsync();

                expect(player1.rejections).toEqual([undoRefused]);
                expect(player1.receivedEvents().length).withContext('the player is sent only the refusal')
                    .toBe(playerEvents + 1);
                expect(player2.receivedEvents().length).withContext('the opponent is sent nothing')
                    .toBe(opponentEvents);

                await player2.answerUndoRequestAsync(UndoRequestAnswer.Deny);

                expect(player2.prompt.menuTitle).withContext('no second request to answer')
                    .toBe('Choose an action');
                expect(player2.gameChatLines.filter((text) => text === `${player1.username} has requested to undo`).length).toBe(1);
            });

            it('stays open when the opponent tries an undo of their own, which is refused', async function () {
                const { player1, player2 } = await unitsInHandGameAsync(contextRef.harness, UndoMode.Request);
                await spendFreeUndoAsync(player1);
                await player1.quickUndoAsync();
                const [playerEvents, opponentEvents] = [player1.receivedEvents().length, player2.receivedEvents().length];

                // the opponent, asked to answer the request, sends an undo of the action they are in
                await player2.quickUndoAsync();

                expect(player2.rejections).toEqual([undoRefused]);
                expect(player2.receivedEvents().length).withContext('the opponent is sent only the refusal')
                    .toBe(opponentEvents + 1);
                expect(player1.receivedEvents().length).withContext('the player is sent nothing')
                    .toBe(playerEvents);

                await player2.answerUndoRequestAsync(UndoRequestAnswer.Allow);

                expect(player1.hand.map((card) => card.name)).toEqual(['Battlefield Marine', 'Battlefield Marine']);
                for (const client of [player1, player2]) {
                    expect(client.availableUndo?.quickSnapshotAvailable).withContext(`${client.id}, no longer waiting`)
                        .not.toBe(QuickUndoAvailableState.WaitingForConfirmation);
                }
            });
        });

        describe('blocking requests', function () {
            /** Has `player1` request an undo and `player2` deny it, `times` times. */
            async function denyRequestsAsync(player1: TestClient, player2: TestClient, times: number): Promise<void> {
                for (let i = 0; i < times; i++) {
                    await player1.quickUndoAsync();
                    await player2.answerUndoRequestAsync(UndoRequestAnswer.Deny);
                }
            }

            it('is offered once the opponent has denied two requests, and not before', async function () {
                const { player1, player2 } = await unitsInHandGameAsync(contextRef.harness, UndoMode.Request);
                await spendFreeUndoAsync(player1);
                const answersOffered = () => player2.prompt.buttons.map((button) => button.text);

                await denyRequestsAsync(player1, player2, 1);
                await player1.quickUndoAsync();
                expect(answersOffered()).withContext('after one denial')
                    .toEqual([UndoRequestAnswer.Allow, UndoRequestAnswer.Deny]);
                await player2.answerUndoRequestAsync(UndoRequestAnswer.Deny);

                await player1.quickUndoAsync();

                expect(answersOffered()).withContext('after two denials')
                    .toEqual([UndoRequestAnswer.Allow, UndoRequestAnswer.Deny, UndoRequestAnswer.DenyAndBlock]);
            });

            it('refuses the blocked player\'s requests for the rest of the game, an undo by the opponent included', async function () {
                const { player1, player2 } = await unitsInHandGameAsync(contextRef.harness, UndoMode.Request);
                await spendFreeUndoAsync(player1);
                await denyRequestsAsync(player1, player2, 2);
                await player1.quickUndoAsync();

                await player2.answerUndoRequestAsync(UndoRequestAnswer.DenyAndBlock);

                expect(player1.gameChatLines).toContain(`${player2.username} has denied the undo request and blocked further undo requests from ${player1.username}`);
                expect(player1.availableUndo?.quickSnapshotAvailable).toBe(QuickUndoAvailableState.UndoRequestsBlocked);

                // the opponent plays on, and uses their own free undo
                await player2.playFromHandAsync('Wampa');
                await player2.quickUndoAsync();
                await player2.playFromHandAsync('Wampa');
                await player1.playFromHandAsync('Battlefield Marine');
                expect(player1.availableUndo?.quickSnapshotAvailable).withContext('still blocked')
                    .toBe(QuickUndoAvailableState.UndoRequestsBlocked);
                const [playerEvents, opponentEvents] = [player1.receivedEvents().length, player2.receivedEvents().length];

                await player1.quickUndoAsync();

                expect(player1.rejections).toEqual([undoRefused]);
                expect(player1.receivedEvents().length).withContext('the player is sent only the refusal')
                    .toBe(playerEvents + 1);
                expect(player2.receivedEvents().length).withContext('the opponent is sent nothing, so no request is made')
                    .toBe(opponentEvents);
            });
        });

        describe('what each player is shown of their undo', function () {
            it('goes through each state of the quick undo, with undo on throughout', async function () {
                const { player1, player2 } = await unitsInHandGameAsync(contextRef.harness, UndoMode.Request);
                const quickUndo = (client: TestClient) => client.availableUndo?.quickSnapshotAvailable;

                expect(quickUndo(player1)).withContext('nothing to undo yet')
                    .toBe(QuickUndoAvailableState.NoSnapshotAvailable);
                await player1.playFromHandAsync('Battlefield Marine');
                expect(quickUndo(player1)).withContext('the free undo')
                    .toBe(QuickUndoAvailableState.FreeUndoAvailable);
                await player1.quickUndoAsync();
                await player1.playFromHandAsync('Battlefield Marine');
                expect(quickUndo(player1)).withContext('a request, once the free undo is spent')
                    .toBe(QuickUndoAvailableState.RequestUndoAvailable);
                await player1.quickUndoAsync();
                expect([quickUndo(player1), quickUndo(player2)]).withContext('both players, while a request is open')
                    .toEqual([QuickUndoAvailableState.WaitingForConfirmation, QuickUndoAvailableState.WaitingForConfirmation]);
                await player2.answerUndoRequestAsync(UndoRequestAnswer.Deny);
                await player1.quickUndoAsync();
                await player2.answerUndoRequestAsync(UndoRequestAnswer.Deny);
                await player1.quickUndoAsync();
                await player2.answerUndoRequestAsync(UndoRequestAnswer.DenyAndBlock);
                expect(quickUndo(player1)).withContext('blocked')
                    .toBe(QuickUndoAvailableState.UndoRequestsBlocked);
                for (const client of [player1, player2]) {
                    expect(client.gameState.undoEnabled).withContext(client.id)
                        .toBeTrue();
                }
            });

            it('shows what an undo to the start of each phase would do, as the server then treats it', async function () {
                const { player1, player2 } = await unitsInHandGameAsync(contextRef.harness, UndoMode.Request);
                const actionPhaseUndo = (client: TestClient) => client.availableUndo?.phaseSnapshotsAvailable?.action;

                // even a player's first such undo asks, and the board starts in the action phase, with no regroup phase yet
                expect(player1.availableUndo?.phaseSnapshotsAvailable).withContext('at the board\'s first action')
                    .toEqual({ action: QuickUndoAvailableState.RequestUndoAvailable, regroup: QuickUndoAvailableState.NoSnapshotAvailable });

                await spendFreeUndoAsync(player1);
                await player1.quickUndoAsync();
                expect([actionPhaseUndo(player1), actionPhaseUndo(player2)]).withContext('both players, while a request is open')
                    .toEqual([QuickUndoAvailableState.WaitingForConfirmation, QuickUndoAvailableState.WaitingForConfirmation]);

                await player2.answerUndoRequestAsync(UndoRequestAnswer.Deny);
                await player1.quickUndoAsync();
                await player2.answerUndoRequestAsync(UndoRequestAnswer.Deny);
                await player1.quickUndoAsync();
                await player2.answerUndoRequestAsync(UndoRequestAnswer.DenyAndBlock);
                expect([actionPhaseUndo(player1), actionPhaseUndo(player2)]).withContext('the blocked player, and the opponent')
                    .toEqual([QuickUndoAvailableState.UndoRequestsBlocked, QuickUndoAvailableState.RequestUndoAvailable]);

                // as shown, the blocked player's undo to the start of the phase is refused
                await player1.phaseUndoAsync(PhaseName.Action);
                expect(player1.rejections).toEqual([undoRefused]);
            });
        });
    });
});

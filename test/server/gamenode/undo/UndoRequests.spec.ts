import { PhaseName, RematchMode, SnapshotType, UndoRequestAnswer } from '../../../../server/game/core/Constants';
import { QuickUndoAvailableState } from '../../../../server/game/core/snapshot/SnapshotInterfaces';
import { UndoMode } from '../../../../server/game/core/snapshot/SnapshotManager';
import type { ICommandRejection } from '../../../../server/gamenode/SocketCommands';
import { CommandRejectionReason, GameCommand } from '../../../../server/gamenode/SocketCommands';
import { serverIntegration } from '../../../helpers/server/ServerIntegrationHelper';
import type { ServerTestHarness } from '../../../helpers/server/ServerTestHarness';
import type { TestClient } from '../../../helpers/server/TestClient';

/** A request-mode game on a board, at player1's action, with units in both hands that each player can play. */
async function requestModeGameAsync(harness: ServerTestHarness) {
    return await harness.startScriptedGameAsync({
        phase: 'action',
        player1: { hand: ['battlefield-marine', 'battlefield-marine'], resources: 20 },
        player2: { hand: ['wampa', 'wampa'], resources: 20 },
    }, { undoMode: UndoMode.Request });
}

/** Plays the card named `name` from `player`'s hand. */
async function playFromHandAsync(player: TestClient, name: string): Promise<void> {
    const card = player.hand.find((candidate) => candidate.name === name);
    expect(card).withContext(`${name} in hand`)
        .toBeDefined();
    await player.clickCardAsync(card.uuid);
}

/**
 * Plays a Battlefield Marine, uses `player`'s free undo on it, and plays it again, so that their next undo is a request;
 * returns with that request not yet made.
 */
async function spendFreeUndoAsync(player: TestClient): Promise<void> {
    await playFromHandAsync(player, 'Battlefield Marine');
    await player.quickUndoAsync();
    await playFromHandAsync(player, 'Battlefield Marine');
    expect(player.availableUndo?.quickSnapshotAvailable).withContext('the next undo is a request')
        .toBe(QuickUndoAvailableState.RequestUndoAvailable);
}

/** The game chat as `client` has been sent it, as text. */
function chatOf(client: TestClient): string[] {
    return client.gameChat.map((entry) => entry.text);
}

/** What a client is sent when the server refuses its undo. */
const undoRefused: ICommandRejection = { command: GameCommand.RollbackToSnapshot, reason: CommandRejectionReason.NotAllowed };

/**
 * Undo requests through the server in request mode (the undo area's rows U4 to U10, U12, U15, U20 and U21): a player's free undo, the
 * request once it is used, the answer, the block, what each player is shown, and an undo the server refuses (nothing to
 * undo, requests blocked, or one naming the opponent; the game over is `UndoPastTheEnd`'s, and settings the game cannot
 * use are `protocol/CommandRejections`'). Which rollbacks the engine says need approval
 * is `test/scenarios/undo`'s; this checks one representative through the server.
 */
describe('Undo requests', function () {
    serverIntegration(function (contextRef) {
        describe('a player\'s free undo', function () {
            it('rolls their first undo that needs no approval back at once', async function () {
                const { player1, player2 } = await requestModeGameAsync(contextRef.harness);
                await playFromHandAsync(player1, 'Battlefield Marine');

                await player1.quickUndoAsync();

                expect(player1.hand.map((card) => card.name)).toEqual(['Battlefield Marine', 'Battlefield Marine']);
                expect(chatOf(player2)).toContain(`${player1.username} has rolled back to their previous action`);
                expect(chatOf(player2)).not.toContain(`${player1.username} has requested to undo`);
            });

            it('is each player\'s own', async function () {
                const { player1, player2 } = await requestModeGameAsync(contextRef.harness);
                await spendFreeUndoAsync(player1);
                await playFromHandAsync(player2, 'Wampa');

                await player2.quickUndoAsync();

                expect(player2.hand.map((card) => card.name)).toEqual(['Wampa', 'Wampa']);
                expect(chatOf(player1)).toContain(`${player2.username} has rolled back to their previous action`);
                expect(chatOf(player1)).not.toContain(`${player2.username} has requested to undo`);
            });

            it('comes back in each new game', async function () {
                const { harness } = contextRef;
                const { owner, guest } = await harness.startLiveGameAsync();
                // passing is an action the owner can always take; undoing it is their free undo
                await harness.playThroughSetupAsync(owner, guest, owner);
                await owner.clickButtonAsync('Pass');
                await owner.quickUndoAsync();
                expect(chatOf(guest)).toContain(`${owner.username} has rolled back to their previous action`);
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
                expect(chatOf(guest).filter((text) => text === `${owner.username} has rolled back to their previous action`).length).toBe(2);
                await owner.clickButtonAsync('Pass');
                expect(owner.availableUndo?.quickSnapshotAvailable).withContext('the new game\'s free undo spent')
                    .toBe(QuickUndoAvailableState.RequestUndoAvailable);
            });

            it('is not used by an undo to an earlier action or a bookmark, which no client sends and which is refused, changing nothing', async function () {
                const { player1, player2 } = await requestModeGameAsync(contextRef.harness);
                await playFromHandAsync(player1, 'Battlefield Marine');
                await playFromHandAsync(player2, 'Wampa');
                const [playerEvents, opponentEvents] = [player1.receivedEvents().length, player2.receivedEvents().length];

                await player1.sendGameMessageAsync(GameCommand.RollbackToSnapshot, { type: SnapshotType.Action, playerId: player1.id, actionOffset: -1 });
                await player1.sendGameMessageAsync(GameCommand.RollbackToSnapshot, { type: SnapshotType.Manual, playerId: player1.id, snapshotId: 0 });

                expect(player1.rejections).toEqual([undoRefused, undoRefused]);
                expect(player1.receivedEvents().length).withContext('the player is sent only the refusals')
                    .toBe(playerEvents + 2);
                expect(player2.receivedEvents().length).withContext('the opponent is sent nothing')
                    .toBe(opponentEvents);

                // the free undo is still there, for the player's next action
                await playFromHandAsync(player1, 'Battlefield Marine');
                await player1.quickUndoAsync();
                expect(player1.hand.map((card) => card.name)).toEqual(['Battlefield Marine']);
                expect(player2.unitsInPlayOf(player2)).withContext('the opponent\'s action stands')
                    .toEqual(['Wampa']);
                expect(chatOf(player2)).toContain(`${player1.username} has rolled back to their previous action`);
                expect(chatOf(player2)).not.toContain(`${player1.username} has requested to undo`);
            });

            it('is spent only on the player\'s own actions: an undo naming the opponent is refused, changing nothing', async function () {
                const { player1, player2 } = await requestModeGameAsync(contextRef.harness);
                await playFromHandAsync(player1, 'Battlefield Marine');
                const opponentEvents = player1.receivedEvents().length;

                await player2.sendGameMessageAsync(GameCommand.RollbackToSnapshot, { type: SnapshotType.Quick, playerId: player1.id });

                expect(player2.rejections).toEqual([undoRefused]);
                expect(player1.receivedEvents().length).withContext('the opponent is sent nothing')
                    .toBe(opponentEvents);

                // the opponent's action stands, and the player's own free undo is still there
                await playFromHandAsync(player2, 'Wampa');
                expect(player2.unitsInPlayOf(player1)).toEqual(['Battlefield Marine']);
                await player2.quickUndoAsync();
                expect(player2.hand.map((card) => card.name)).toEqual(['Wampa', 'Wampa']);
                expect(chatOf(player1)).toContain(`${player2.username} has rolled back to their previous action`);
                expect(chatOf(player1)).not.toContain(`${player2.username} has requested to undo`);
            });

            it('is neither used nor turned into a request by an undo with nothing to undo, which is refused', async function () {
                const { player1, player2 } = await requestModeGameAsync(contextRef.harness);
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

        describe('the request', function () {
            it('is made even for a player\'s first undo, when the undo would take back what the opponent has seen', async function () {
                const { harness } = contextRef;
                const { owner, guest } = await harness.startLiveGameAsync();
                const { active, waiting } = await harness.playThroughSetupAsync(owner, guest);

                // an undo at the first action reaches back into the setup: both players' hands and resources
                await active.quickUndoAsync();

                expect(chatOf(waiting)).toContain(`${active.username} has requested to undo`);
                expect(waiting.prompt.buttons.map((button) => button.text)).toEqual([UndoRequestAnswer.Allow, UndoRequestAnswer.Deny]);
            });

            it('is shown to both players: the chat line, the opponent\'s prompt, and the waiting', async function () {
                const { player1, player2 } = await requestModeGameAsync(contextRef.harness);
                await spendFreeUndoAsync(player1);

                await player1.quickUndoAsync();

                expect(chatOf(player2)).toContain(`${player1.username} has requested to undo`);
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
                const { player1, player2 } = await requestModeGameAsync(contextRef.harness);
                await spendFreeUndoAsync(player1);
                await player1.quickUndoAsync();

                await player2.answerUndoRequestAsync(UndoRequestAnswer.Allow);

                expect(player1.hand.map((card) => card.name)).toEqual(['Battlefield Marine', 'Battlefield Marine']);
                expect(player2.unitsInPlayOf(player1)).toEqual([]);
                expect(chatOf(player2)).toContain(`${player1.username} has rolled back to their previous action`);
                expect(player1.prompt.menuTitle).withContext('back at the action undone')
                    .toBe('Choose an action');
            });

            it('changes nothing but the chat when the opponent denies it', async function () {
                const { player1, player2 } = await requestModeGameAsync(contextRef.harness);
                await spendFreeUndoAsync(player1);
                await player1.quickUndoAsync();

                await player2.answerUndoRequestAsync(UndoRequestAnswer.Deny);

                expect(player1.hand.map((card) => card.name)).toEqual(['Battlefield Marine']);
                expect(player2.unitsInPlayOf(player1)).toEqual(['Battlefield Marine']);
                expect(chatOf(player1)).toContain(`${player2.username} has denied the undo request`);
                expect(player2.prompt.menuTitle).withContext('back to the opponent\'s action')
                    .toBe('Choose an action');
                expect(player1.availableUndo?.quickSnapshotAvailable).withContext('free to ask again')
                    .toBe(QuickUndoAvailableState.RequestUndoAvailable);
            });

            it('is made for an undo to the start of a phase ("Advanced Undo"), even as the player\'s first undo, and rolls back once allowed', async function () {
                const { player1, player2 } = await requestModeGameAsync(contextRef.harness);
                await playFromHandAsync(player1, 'Battlefield Marine');
                await playFromHandAsync(player2, 'Wampa');

                await player1.phaseUndoAsync(PhaseName.Action);

                expect(chatOf(player2)).toContain(`${player1.username} has requested to undo`);
                expect(player2.prompt.menuTitle).toBe('Your opponent would like to undo to the start of the action phase (round 1)');

                await player2.answerUndoRequestAsync(UndoRequestAnswer.Allow);

                expect(player1.hand.map((card) => card.name)).toEqual(['Battlefield Marine', 'Battlefield Marine']);
                expect(player2.hand.map((card) => card.name)).toEqual(['Wampa', 'Wampa']);
                expect(chatOf(player2)).toContain(`${player1.username} has rolled back to the start of the action phase (round 1)`);
            });

            it('is the only one open: another request while it is open is refused, and the opponent is asked once', async function () {
                const { player1, player2 } = await requestModeGameAsync(contextRef.harness);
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
                expect(chatOf(player2).filter((text) => text === `${player1.username} has requested to undo`).length).toBe(1);
            });

            it('stays open when the opponent tries an undo of their own, which is refused', async function () {
                const { player1, player2 } = await requestModeGameAsync(contextRef.harness);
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

            it('is offered once the opponent has denied two requests', async function () {
                const { player1, player2 } = await requestModeGameAsync(contextRef.harness);
                await spendFreeUndoAsync(player1);
                await denyRequestsAsync(player1, player2, 2);

                await player1.quickUndoAsync();

                expect(player2.prompt.buttons.map((button) => button.text))
                    .toEqual([UndoRequestAnswer.Allow, UndoRequestAnswer.Deny, UndoRequestAnswer.DenyAndBlock]);
            });

            it('refuses the blocked player\'s requests for the rest of the game, an undo by the opponent included', async function () {
                const { player1, player2 } = await requestModeGameAsync(contextRef.harness);
                await spendFreeUndoAsync(player1);
                await denyRequestsAsync(player1, player2, 2);
                await player1.quickUndoAsync();

                await player2.answerUndoRequestAsync(UndoRequestAnswer.DenyAndBlock);

                expect(chatOf(player1)).toContain(`${player2.username} has denied the undo request and blocked further undo requests from ${player1.username}`);
                expect(player1.availableUndo?.quickSnapshotAvailable).toBe(QuickUndoAvailableState.UndoRequestsBlocked);

                // the opponent plays on, and uses their own free undo
                await playFromHandAsync(player2, 'Wampa');
                await player2.quickUndoAsync();
                await playFromHandAsync(player2, 'Wampa');
                await playFromHandAsync(player1, 'Battlefield Marine');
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
                const { player1, player2 } = await requestModeGameAsync(contextRef.harness);
                const quickUndo = (client: TestClient) => client.availableUndo?.quickSnapshotAvailable;

                expect(quickUndo(player1)).withContext('nothing to undo yet')
                    .toBe(QuickUndoAvailableState.NoSnapshotAvailable);
                await playFromHandAsync(player1, 'Battlefield Marine');
                expect(quickUndo(player1)).withContext('the free undo')
                    .toBe(QuickUndoAvailableState.FreeUndoAvailable);
                await player1.quickUndoAsync();
                await playFromHandAsync(player1, 'Battlefield Marine');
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

            it('counts the actions and phases a free-undo player can go back to', async function () {
                const { player1, player2 } = await contextRef.harness.startScriptedGameAsync({
                    phase: 'action',
                    player1: { hand: ['battlefield-marine', 'battlefield-marine'], resources: 20 },
                    player2: { hand: ['wampa'], resources: 20 },
                });
                expect(player1.availableUndo).withContext('at the board\'s first action')
                    .toEqual({
                        startOfCurrentAction: true,
                        actionSnapshots: 0,
                        actionPhaseSnapshots: 1,
                        regroupPhaseSnapshots: 0,
                        quickSnapshotAvailable: QuickUndoAvailableState.NoSnapshotAvailable,
                    });

                await playFromHandAsync(player1, 'Battlefield Marine');
                await player2.clickButtonAsync('Pass');
                await playFromHandAsync(player1, 'Battlefield Marine');

                expect(player1.availableUndo).withContext('after two actions of their own, waiting on the opponent')
                    .toEqual({
                        startOfCurrentAction: false,
                        actionSnapshots: 2,
                        actionPhaseSnapshots: 1,
                        regroupPhaseSnapshots: 0,
                        quickSnapshotAvailable: QuickUndoAvailableState.FreeUndoAvailable,
                    });
                expect(player2.availableUndo).withContext('the opponent, at their action')
                    .toEqual({
                        startOfCurrentAction: true,
                        actionSnapshots: 1,
                        actionPhaseSnapshots: 1,
                        regroupPhaseSnapshots: 0,
                        quickSnapshotAvailable: QuickUndoAvailableState.FreeUndoAvailable,
                    });
            });
        });
    });
});

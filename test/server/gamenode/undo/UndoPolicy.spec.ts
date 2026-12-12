import { PhaseName, RematchMode } from '../../../../server/game/core/Constants';
import { PromptType } from '../../../../server/game/core/gameSteps/PromptInterfaces';
import { QuickUndoAvailableState } from '../../../../server/game/core/snapshot/SnapshotInterfaces';
import { UndoMode } from '../../../../server/game/core/snapshot/SnapshotManager';
import { Lobby } from '../../../../server/gamenode/Lobby';
import type { ICommandRejection } from '../../../../server/gamenode/SocketCommands';
import { CommandRejectionReason, LobbyCommand, LobbySettingKeys } from '../../../../server/gamenode/SocketCommands';
import { serverIntegration } from '../../../helpers/server/ServerIntegrationHelper';
import type { ServerTestHarness } from '../../../helpers/server/ServerTestHarness';
import type { TestClient } from '../../../helpers/server/TestClient';
import { unitsInHandGameAsync } from '../../../helpers/server/UndoSteps';

/** What a client is sent when the server refuses to change a lobby setting. */
const settingRefused: ICommandRejection = { command: LobbyCommand.UpdateSetting, reason: CommandRejectionReason.NotAllowed };

/**
 * The undo the first player is offered at a game's first action, which tells the game's policy apart: in request mode it
 * is a request, since it would take back the setup the opponent has seen, and in free mode it is an undo at once.
 */
async function undoOfferedAtFirstActionAsync(harness: ServerTestHarness, player1: TestClient, player2: TestClient): Promise<QuickUndoAvailableState> {
    const { active } = await harness.playThroughSetupAsync(player1, player2);
    return active.availableUndo?.quickSnapshotAvailable;
}

/**
 * The undo policy each lobby runs (the undo area's rows U1 to U3, U11, U18 and U19): request mode in public and quick
 * lobbies, free undo in private ones, the owner's `requestUndo` setting, which only a private lobby has and only before a
 * game, and what free undo does and what a free-undo player is shown of it. Requests are `UndoRequests`'.
 */
describe('Undo policy', function () {
    serverIntegration(function (contextRef) {
        describe('the policy each kind of lobby starts with', function () {
            it('is request mode in a public lobby, as the players are shown it and the game runs it', async function () {
                const { harness } = contextRef;
                const { owner, guest } = await harness.startLiveGameAsync();

                for (const client of [owner, guest]) {
                    expect(client.lobbyState.settings.requestUndo).withContext(client.id)
                        .toBeTrue();
                }
                expect(await undoOfferedAtFirstActionAsync(harness, owner, guest)).toBe(QuickUndoAvailableState.RequestUndoAvailable);
            });

            it('is request mode in a quick match', async function () {
                const { harness } = contextRef;
                const { first, second } = await harness.startQuickGameAsync();

                for (const client of [first, second]) {
                    expect(client.lobbyState.settings.requestUndo).withContext(client.id)
                        .toBeTrue();
                }
                expect(await undoOfferedAtFirstActionAsync(harness, first, second)).toBe(QuickUndoAvailableState.RequestUndoAvailable);
            });

            it('is free undo in a private lobby', async function () {
                const { harness } = contextRef;
                const { owner, guest } = await harness.startLiveGameAsync({}, {}, { isPrivate: true });

                for (const client of [owner, guest]) {
                    expect(client.lobbyState.settings.requestUndo).withContext(client.id)
                        .toBeFalse();
                }
                expect(await undoOfferedAtFirstActionAsync(harness, owner, guest)).toBe(QuickUndoAvailableState.FreeUndoAvailable);
            });
        });

        describe('the owner\'s setting', function () {
            it('turns confirmation on for a private lobby\'s game, as the players are shown it and the lobby chat announces it', async function () {
                const { harness } = contextRef;
                const lobby = await harness.createLobbyWithGuestAsync({}, {}, { isPrivate: true });

                await lobby.owner.updateSettingAsync(LobbySettingKeys.RequestUndo, true);

                expect(lobby.guest.lobbyState.settings.requestUndo).toBeTrue();
                expect(lobby.guest.lobbyChat.map((entry) => entry.text)).toContain(`${lobby.owner.username} has enabled undo confirmation`);
                await harness.startLobbyGameAsync(lobby);
                expect(await undoOfferedAtFirstActionAsync(harness, lobby.owner, lobby.guest)).toBe(QuickUndoAvailableState.RequestUndoAvailable);
            });

            it('turns confirmation off again before a private lobby\'s game', async function () {
                const { harness } = contextRef;
                const lobby = await harness.createLobbyWithGuestAsync({}, {}, { isPrivate: true });
                await lobby.owner.updateSettingAsync(LobbySettingKeys.RequestUndo, true);

                await lobby.owner.updateSettingAsync(LobbySettingKeys.RequestUndo, false);

                expect(lobby.guest.lobbyState.settings.requestUndo).toBeFalse();
                expect(lobby.guest.lobbyChat.map((entry) => entry.text)).toContain(`${lobby.owner.username} has disabled undo confirmation`);
                await harness.startLobbyGameAsync(lobby);
                expect(await undoOfferedAtFirstActionAsync(harness, lobby.owner, lobby.guest)).toBe(QuickUndoAvailableState.FreeUndoAvailable);
            });

            it('carries over to a rematch', async function () {
                const { harness } = contextRef;
                const lobby = await harness.createLobbyWithGuestAsync({}, {}, { isPrivate: true });
                await lobby.owner.updateSettingAsync(LobbySettingKeys.RequestUndo, true);
                await harness.startLobbyGameAsync(lobby);
                const { owner, guest } = lobby;
                await guest.concedeAsync();
                await guest.requestRematchAsync(RematchMode.Regular);
                await owner.rematchAsync();

                await owner.setReadyStatusAsync(true);
                await guest.setReadyStatusAsync(true);
                await owner.startGameAsync();

                expect(guest.lobbyState.settings.requestUndo).toBeTrue();
                expect(await undoOfferedAtFirstActionAsync(harness, owner, guest)).toBe(QuickUndoAvailableState.RequestUndoAvailable);
            });

            it('cannot be changed in a public lobby, whose game keeps request mode', async function () {
                const { harness } = contextRef;
                const lobby = await harness.createLobbyWithGuestAsync();
                const guestEvents = lobby.guest.receivedEvents().length;

                await lobby.owner.updateSettingAsync(LobbySettingKeys.RequestUndo, false);

                expect(lobby.owner.rejections).toEqual([settingRefused]);
                expect(lobby.guest.receivedEvents().length).withContext('the guest is sent nothing')
                    .toBe(guestEvents);
                await harness.startLobbyGameAsync(lobby);
                expect(lobby.guest.lobbyState.settings.requestUndo).toBeTrue();
                expect(await undoOfferedAtFirstActionAsync(harness, lobby.owner, lobby.guest)).toBe(QuickUndoAvailableState.RequestUndoAvailable);
            });

            it('cannot be changed by either player of a quick match before its game starts, whose game keeps request mode', async function () {
                const { harness } = contextRef;
                const { first, second } = await harness.matchQuickLobbyAsync();

                await first.updateSettingAsync(LobbySettingKeys.RequestUndo, false);
                await second.updateSettingAsync(LobbySettingKeys.RequestUndo, false);

                for (const client of [first, second]) {
                    expect(client.rejections).withContext(client.id)
                        .toEqual([settingRefused]);
                }
                await harness.clock.advanceAsync(Lobby.QuickLobbyCountdownMs);
                expect(first.lobbyState.settings.requestUndo).toBeTrue();
                expect(await undoOfferedAtFirstActionAsync(harness, first, second)).toBe(QuickUndoAvailableState.RequestUndoAvailable);
            });

            it('cannot be changed while the lobby has a game, even one that is over, and can once a rematch has replaced it', async function () {
                const { harness } = contextRef;
                const { owner, guest } = await harness.startLiveGameAsync({}, {}, { isPrivate: true });
                const guestEventsInTheGame = guest.receivedEvents().length;

                await owner.updateSettingAsync(LobbySettingKeys.RequestUndo, true);

                expect(owner.rejections).toEqual([settingRefused]);
                expect(guest.receivedEvents().length).withContext('the guest is sent nothing during the game')
                    .toBe(guestEventsInTheGame);

                // the game that ended can still be undone past its end, in the undo mode it started with
                await guest.concedeAsync();
                const guestEventsAfterTheEnd = guest.receivedEvents().length;
                await owner.updateSettingAsync(LobbySettingKeys.RequestUndo, true);

                expect(owner.rejections).toEqual([settingRefused, settingRefused]);
                expect(guest.receivedEvents().length).withContext('the guest is sent nothing after the end')
                    .toBe(guestEventsAfterTheEnd);

                await guest.requestRematchAsync(RematchMode.Regular);
                await owner.rematchAsync();
                await owner.updateSettingAsync(LobbySettingKeys.RequestUndo, true);

                expect(owner.rejections.length).withContext('no new refusal')
                    .toBe(2);
                expect(guest.lobbyState.settings.requestUndo).toBeTrue();
                expect(guest.lobbyChat.map((entry) => entry.text)).toContain(`${owner.username} has enabled undo confirmation`);
            });
        });

        describe('free undo', function () {
            it('rolls each quick undo back at once, as often as the player likes, without asking the opponent', async function () {
                const { player1, player2 } = await unitsInHandGameAsync(contextRef.harness, UndoMode.Free);
                await player1.playFromHandAsync('Battlefield Marine');
                await player2.clickButtonAsync('Pass');
                await player1.playFromHandAsync('Battlefield Marine');

                await player1.quickUndoAsync();
                await player1.quickUndoAsync();

                expect(player1.hand.map((card) => card.name)).toEqual(['Battlefield Marine', 'Battlefield Marine']);
                expect(player2.unitsInPlayOf(player1)).toEqual([]);
                const chat = player2.gameChatLines;
                expect(chat.filter((text) => text === `${player1.username} has rolled back to their previous action`).length).toBe(2);
                expect(chat).not.toContain(`${player1.username} has requested to undo`);
            });

            it('rolls back to the start of the action phase at once ("Advanced Undo")', async function () {
                const { player1, player2 } = await unitsInHandGameAsync(contextRef.harness, UndoMode.Free);
                await player1.playFromHandAsync('Battlefield Marine');
                await player2.playFromHandAsync('Wampa');

                await player1.phaseUndoAsync(PhaseName.Action);

                expect(player1.hand.map((card) => card.name)).toEqual(['Battlefield Marine', 'Battlefield Marine']);
                expect(player2.hand.map((card) => card.name)).toEqual(['Wampa', 'Wampa']);
                expect(player2.gameChatLines).toContain(`${player1.username} has rolled back to the start of the action phase (round 1)`);
            });

            it('rolls back to the start of the regroup phase at once ("Advanced Undo")', async function () {
                const { player1, player2 } = await unitsInHandGameAsync(contextRef.harness, UndoMode.Free);
                await player1.clickButtonAsync('Pass');
                await player2.clickButtonAsync('Pass');
                await player2.clickButtonAsync('Skip Resourcing');
                await player1.clickButtonAsync('Skip Resourcing');
                expect(player1.prompt.promptType).withContext('at the next round\'s first action')
                    .toBe(PromptType.ActionWindow);

                await player1.phaseUndoAsync(PhaseName.Regroup);

                expect(player1.prompt.promptType).withContext('back in the resource step')
                    .toBe(PromptType.Resource);
                expect(player2.prompt.promptType).toBe(PromptType.Resource);
                expect(player2.gameChatLines).withContext('the round undone to, not the one the game was in')
                    .toContain(`${player1.username} has rolled back to the start of the regroup phase (round 1)`);
            });

            it('shows each player how many actions and phases they can go back to, and that each undo is free', async function () {
                const { player1, player2 } = await unitsInHandGameAsync(contextRef.harness, UndoMode.Free);
                // the board starts in the action phase, so there is no regroup phase to go back to yet
                const phaseUndoOnlyToTheActionPhase = {
                    action: QuickUndoAvailableState.FreeUndoAvailable,
                    regroup: QuickUndoAvailableState.NoSnapshotAvailable,
                };
                expect(player1.availableUndo).withContext('at the board\'s first action')
                    .toEqual({
                        startOfCurrentAction: true,
                        actionSnapshots: 0,
                        actionPhaseSnapshots: 1,
                        regroupPhaseSnapshots: 0,
                        quickSnapshotAvailable: QuickUndoAvailableState.NoSnapshotAvailable,
                        phaseSnapshotsAvailable: phaseUndoOnlyToTheActionPhase,
                    });

                await player1.playFromHandAsync('Battlefield Marine');
                await player2.clickButtonAsync('Pass');
                await player1.playFromHandAsync('Battlefield Marine');

                expect(player1.availableUndo).withContext('after two actions of their own, waiting on the opponent')
                    .toEqual({
                        startOfCurrentAction: false,
                        actionSnapshots: 2,
                        actionPhaseSnapshots: 1,
                        regroupPhaseSnapshots: 0,
                        quickSnapshotAvailable: QuickUndoAvailableState.FreeUndoAvailable,
                        phaseSnapshotsAvailable: phaseUndoOnlyToTheActionPhase,
                    });
                expect(player2.availableUndo).withContext('the opponent, at their action')
                    .toEqual({
                        startOfCurrentAction: true,
                        actionSnapshots: 1,
                        actionPhaseSnapshots: 1,
                        regroupPhaseSnapshots: 0,
                        quickSnapshotAvailable: QuickUndoAvailableState.FreeUndoAvailable,
                        phaseSnapshotsAvailable: phaseUndoOnlyToTheActionPhase,
                    });
            });
        });
    });
});

import { PhaseName, RematchMode } from '../../../../server/game/core/Constants';
import { PromptType } from '../../../../server/game/core/gameSteps/PromptInterfaces';
import { QuickUndoAvailableState } from '../../../../server/game/core/snapshot/SnapshotInterfaces';
import { CommandRejectionReason, LobbyCommand, LobbySettingKeys } from '../../../../server/gamenode/SocketCommands';
import { serverIntegration } from '../../../helpers/server/ServerIntegrationHelper';
import type { ServerTestHarness } from '../../../helpers/server/ServerTestHarness';
import type { TestClient } from '../../../helpers/server/TestClient';

/**
 * The undo the first player is offered at a game's first action, which tells the game's policy apart: in request mode it
 * is a request, since it would take back the setup the opponent has seen, and in free mode it is an undo at once.
 */
async function undoOfferedAtFirstActionAsync(harness: ServerTestHarness, player1: TestClient, player2: TestClient): Promise<QuickUndoAvailableState> {
    const { active } = await harness.playThroughSetupAsync(player1, player2);
    return active.availableUndo?.quickSnapshotAvailable;
}

/** A free-undo game on a board, at player1's action, with units in both hands that each player can play. */
async function freeUndoGameAsync(harness: ServerTestHarness) {
    return await harness.startScriptedGameAsync({
        phase: 'action',
        player1: { hand: ['battlefield-marine', 'battlefield-marine'], resources: 20 },
        player2: { hand: ['wampa'], resources: 20 },
    });
}

/** Plays the card named `name` from `player`'s hand. */
async function playFromHandAsync(player: TestClient, name: string): Promise<void> {
    const card = player.hand.find((candidate) => candidate.name === name);
    expect(card).withContext(`${name} in hand`)
        .toBeDefined();
    await player.clickCardAsync(card.uuid);
}

/**
 * The undo policy each lobby runs (the undo area's rows U1 to U3, U11 and U19): request mode in public and quick lobbies,
 * free undo in private ones, the owner's `requestUndo` setting, and what free undo does. Requests are `UndoRequests`'.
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
            it('turns confirmation off for a public lobby\'s game, as the players are shown it and the lobby chat announces it', async function () {
                const { harness } = contextRef;
                const lobby = await harness.createLobbyWithGuestAsync();

                await lobby.owner.updateSettingAsync(LobbySettingKeys.RequestUndo, false);

                expect(lobby.guest.lobbyState.settings.requestUndo).toBeFalse();
                expect(lobby.guest.lobbyChat.map((entry) => entry.text)).toContain(`${lobby.owner.username} has disabled undo confirmation`);
                await harness.startLobbyGameAsync(lobby);
                expect(await undoOfferedAtFirstActionAsync(harness, lobby.owner, lobby.guest)).toBe(QuickUndoAvailableState.FreeUndoAvailable);
            });

            it('turns confirmation on for a private lobby\'s game', async function () {
                const { harness } = contextRef;
                const lobby = await harness.createLobbyWithGuestAsync({}, {}, { isPrivate: true });

                await lobby.owner.updateSettingAsync(LobbySettingKeys.RequestUndo, true);

                expect(lobby.guest.lobbyState.settings.requestUndo).toBeTrue();
                expect(lobby.guest.lobbyChat.map((entry) => entry.text)).toContain(`${lobby.owner.username} has enabled undo confirmation`);
                await harness.startLobbyGameAsync(lobby);
                expect(await undoOfferedAtFirstActionAsync(harness, lobby.owner, lobby.guest)).toBe(QuickUndoAvailableState.RequestUndoAvailable);
            });

            it('carries over to a rematch', async function () {
                const { harness } = contextRef;
                const lobby = await harness.createLobbyWithGuestAsync();
                await lobby.owner.updateSettingAsync(LobbySettingKeys.RequestUndo, false);
                await harness.startLobbyGameAsync(lobby);
                const { owner, guest } = lobby;
                await guest.concedeAsync();
                await guest.requestRematchAsync(RematchMode.Regular);
                await owner.rematchAsync();

                await owner.setReadyStatusAsync(true);
                await guest.setReadyStatusAsync(true);
                await owner.startGameAsync();

                expect(guest.lobbyState.settings.requestUndo).toBeFalse();
                expect(await undoOfferedAtFirstActionAsync(harness, owner, guest)).toBe(QuickUndoAvailableState.FreeUndoAvailable);
            });

            it('cannot be changed while a game is in progress, and can be once it is over', async function () {
                const { harness } = contextRef;
                const { owner, guest } = await harness.startLiveGameAsync();

                await owner.updateSettingAsync(LobbySettingKeys.RequestUndo, false);

                expect(owner.rejections).toEqual([{ command: LobbyCommand.UpdateSetting, reason: CommandRejectionReason.NotAllowed }]);
                for (const client of [owner, guest]) {
                    expect(client.lobbyState.settings.requestUndo).withContext(client.id)
                        .toBeTrue();
                }
                expect(guest.lobbyChat.map((entry) => entry.text)).not.toContain(`${owner.username} has disabled undo confirmation`);

                await guest.concedeAsync();
                await owner.updateSettingAsync(LobbySettingKeys.RequestUndo, false);

                expect(owner.rejections.length).withContext('no new refusal')
                    .toBe(1);
                expect(guest.lobbyState.settings.requestUndo).toBeFalse();
            });
        });

        describe('free undo', function () {
            it('rolls each quick undo back at once, as often as the player likes, without asking the opponent', async function () {
                const { player1, player2 } = await freeUndoGameAsync(contextRef.harness);
                await playFromHandAsync(player1, 'Battlefield Marine');
                await player2.clickButtonAsync('Pass');
                await playFromHandAsync(player1, 'Battlefield Marine');

                await player1.quickUndoAsync();
                await player1.quickUndoAsync();

                expect(player1.hand.map((card) => card.name)).toEqual(['Battlefield Marine', 'Battlefield Marine']);
                expect(player2.unitsInPlayOf(player1)).toEqual([]);
                const chat = player2.gameChat.map((entry) => entry.text);
                expect(chat.filter((text) => text === `${player1.username} has rolled back to their previous action`).length).toBe(2);
                expect(chat).not.toContain(`${player1.username} has requested to undo`);
            });

            it('rolls back to the start of the action phase at once ("Advanced Undo")', async function () {
                const { player1, player2 } = await freeUndoGameAsync(contextRef.harness);
                await playFromHandAsync(player1, 'Battlefield Marine');
                await playFromHandAsync(player2, 'Wampa');

                await player1.phaseUndoAsync(PhaseName.Action);

                expect(player1.hand.map((card) => card.name)).toEqual(['Battlefield Marine', 'Battlefield Marine']);
                expect(player2.hand.map((card) => card.name)).toEqual(['Wampa']);
                expect(player2.gameChat.map((entry) => entry.text)).toContain(`${player1.username} has rolled back to the start of the action phase (round 1)`);
            });

            it('rolls back to the start of the regroup phase at once ("Advanced Undo")', async function () {
                const { player1, player2 } = await freeUndoGameAsync(contextRef.harness);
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
                expect(player2.gameChat.map((entry) => entry.text)).withContext('the round undone to, not the one the game was in')
                    .toContain(`${player1.username} has rolled back to the start of the regroup phase (round 1)`);
            });
        });
    });
});

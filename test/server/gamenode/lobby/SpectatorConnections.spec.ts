import { RematchMode } from '../../../../server/game/core/Constants';
import { UndoMode } from '../../../../server/game/core/snapshot/SnapshotManager';
import { Lobby } from '../../../../server/gamenode/Lobby';
import { LobbySettingKeys } from '../../../../server/gamenode/SocketCommands';
import { premierBestOfThree } from '../../../helpers/server/MatchConfigs';
import { serverIntegration } from '../../../helpers/server/ServerIntegrationHelper';
import type { ServerTestHarness } from '../../../helpers/server/ServerTestHarness';
import type { ITestClientOptions, TestClient } from '../../../helpers/server/TestClient';

const loggedIn: ITestClientOptions = { authenticated: true };

/**
 * The spectator branch of the socket path (`GameServer.onConnectionAsync`). A spectator registers over HTTP
 * (`spectate-game`, whose rules `GameServerAnonymousRestrictions` covers) while a game is running, then
 * connects with the spectator flag. The refactor-readiness checklist's rows C4 to C8 and C22 (admission), and D7 and D8
 * (leaving). Someone not already watching is admitted only while a game is being played: not once it has ended, nor
 * between the games of a rematch or a best-of-three (`Lobby.isOpenToNewSpectators`).
 */
describe('Spectator connections', function () {
    /** A logged-in user registered to spectate the game in `lobbyId`. */
    async function registeredSpectatorAsync(harness: ServerTestHarness, lobbyId: string): Promise<TestClient> {
        const spectator = harness.createClient(loggedIn);
        const response = await spectator.spectateGameAsync(lobbyId);
        expect(response.status).withContext(JSON.stringify(response.body))
            .toBe(200);
        return spectator;
    }

    /** Expects a new logged-in user to be refused registering to spectate the game in `lobbyId`, because it has ended. */
    async function expectNewSpectatorRefusedAsync(harness: ServerTestHarness, lobbyId: string, context: string): Promise<void> {
        const response = await harness.createClient(loggedIn).spectateGameAsync(lobbyId);
        expect(response.status).withContext(context)
            .toBe(404);
        expect(response.body).withContext(context)
            .toEqual({ success: false, message: 'This game has ended' });
    }

    /** The games offered for spectating (`/api/ongoing-games`), by lobby id, and how many games it counts as under way. */
    async function gamesInProgressAsync(harness: ServerTestHarness): Promise<{ listed: string[]; counted: number }> {
        const response = await harness.api.get('/api/ongoing-games');
        return {
            listed: (response.body.ongoingGames as { id: string }[]).map((game) => game.id),
            counted: response.body.numberOfOngoingGames,
        };
    }

    serverIntegration(function (contextRef) {
        it('admits a registered spectator, who is sent the game in progress', async function () {
            const { harness } = contextRef;
            const { lobbyId } = await harness.startLiveGameAsync();
            const spectator = await registeredSpectatorAsync(harness, lobbyId);

            await spectator.connectAsync({ spectator: true });

            expect(spectator.isConnected).toBeTrue();
            expect(spectator.gameState).toBeDefined();
        });

        it('moves a spectator to a second tab, disconnecting the first', async function () {
            const { harness } = contextRef;
            const { lobbyId } = await harness.startLiveGameAsync();
            const spectator = await registeredSpectatorAsync(harness, lobbyId);
            await spectator.connectAsync({ spectator: true });

            await spectator.connectAsync({ spectator: true });

            expect(spectator.previousSocket.connected).toBeFalse();
            expect(spectator.isConnected).toBeTrue();
            expect(spectator.gameState).toBeDefined();
        });

        it('disconnects an anonymous socket asking to spectate', async function () {
            const { harness } = contextRef;
            await harness.startLiveGameAsync();
            const anonymous = harness.createClient();

            await anonymous.connectAsync({ spectator: true });

            expect(anonymous.isConnected).toBeFalse();
            expect(anonymous.receivedEvents()).toEqual([]);
        });

        it('disconnects a socket asking to spectate when its user has not registered as a spectator', async function () {
            const { harness } = contextRef;
            await harness.startLiveGameAsync();
            const unregistered = harness.createClient(loggedIn);

            await unregistered.connectAsync({ spectator: true });

            expect(unregistered.isConnected).toBeFalse();
            expect(unregistered.receivedEvents()).toEqual([]);
        });

        it('disconnects a registered spectator whose game has gone, and forgets the registration', async function () {
            const { harness } = contextRef;
            const { owner, guest, lobbyId } = await harness.startLiveGameAsync();
            const spectator = await registeredSpectatorAsync(harness, lobbyId);

            // both players leave, which empties the lobby and removes it
            await guest.manualDisconnectAsync();
            await owner.manualDisconnectAsync();
            await spectator.connectAsync({ spectator: true });

            expect(spectator.isConnected).toBeFalse();
            expect(spectator.gameState).toBeUndefined();
            expect(await spectator.hasNoPlaceAsync()).withContext('the registration is forgotten')
                .toBeTrue();
        });

        it('disconnects a registered spectator once the lobby stops allowing spectators, and forgets the registration', async function () {
            const { harness } = contextRef;
            // the owner changes the setting in the pre-game lobby, as the client offers it: before the first game, and
            // here between the games of a rematch, where the lobby still counts as having a game for a spectator
            const lobby = await harness.createLobbyWithGuestAsync({}, {}, { isPrivate: true });
            const { owner, guest, lobbyId } = lobby;
            await owner.updateSettingAsync(LobbySettingKeys.AllowSpectators, true);
            await harness.startLobbyGameAsync(lobby);
            const spectator = await registeredSpectatorAsync(harness, lobbyId);
            await guest.concedeAsync();
            await owner.requestRematchAsync(RematchMode.Regular);
            await guest.rematchAsync();

            await owner.updateSettingAsync(LobbySettingKeys.AllowSpectators, false);
            await spectator.connectAsync({ spectator: true });

            expect(spectator.isConnected).toBeFalse();
            expect(spectator.gameState).toBeUndefined();
            expect(await spectator.hasNoPlaceAsync()).withContext('the registration is forgotten')
                .toBeTrue();
        });

        it('refuses to register a spectator who is still playing in a lobby', async function () {
            const { harness } = contextRef;
            const { lobbyId } = await harness.startLiveGameAsync();
            const { owner: player } = await harness.createLobbyWithGuestAsync(loggedIn);

            const response = await player.spectateGameAsync(lobbyId);

            expect(response.status).toBe(403);
            expect(response.body).toEqual({ success: false, message: 'User is already in a game' });
        });

        it('keeps an admitted spectator up to date as the game goes on', async function () {
            const { harness } = contextRef;
            const { owner, guest, lobbyId } = await harness.startLiveGameAsync();
            const spectator = await registeredSpectatorAsync(harness, lobbyId);
            await spectator.connectAsync({ spectator: true });

            await guest.concedeAsync();

            expect(spectator.gameState.winners).toEqual([owner.spectatorSeat.name]);
        });

        it('keeps a spectator watching between the games of a rematch, sending them the lobby and then the next game', async function () {
            const { harness } = contextRef;
            const { owner, guest, lobbyId } = await harness.startLiveGameAsync();
            const spectator = await registeredSpectatorAsync(harness, lobbyId);
            await spectator.connectAsync({ spectator: true });
            await guest.concedeAsync();
            await owner.requestRematchAsync(RematchMode.Regular);
            await guest.rematchAsync();

            // between games, a spectator is sent the lobby state when they connect
            await spectator.disconnectTransportAsync();
            await spectator.connectAsync({ spectator: true });
            const lobbyIdBetweenGames = spectator.lobbyState?.id;
            const gameBetweenGames = spectator.gameState;
            await owner.setReadyStatusAsync(true);
            await guest.setReadyStatusAsync(true);
            await owner.startGameAsync();

            expect(spectator.isConnected).toBeTrue();
            expect(lobbyIdBetweenGames).toBe(lobbyId);
            expect(gameBetweenGames).toBeUndefined();
            expect(spectator.gameState).withContext('the next game reaches the spectator')
                .toBeDefined();
        });

        describe('once its game has ended', function () {
            it('refuses a new spectator, and leaves the game off the spectate list while still counting it', async function () {
                const { harness } = contextRef;
                const { guest, lobbyId } = await harness.startLiveGameAsync();
                const whilePlayed = await gamesInProgressAsync(harness);

                await guest.concedeAsync();

                await expectNewSpectatorRefusedAsync(harness, lobbyId, 'after the end');
                expect(whilePlayed).toEqual({ listed: [lobbyId], counted: 1 });
                expect(await gamesInProgressAsync(harness)).toEqual({ listed: [], counted: 1 });
            });

            it('refuses a new spectator between the games of a rematch, and admits one once the next game starts', async function () {
                const { harness } = contextRef;
                const { owner, guest, lobbyId } = await harness.startLiveGameAsync();
                await guest.concedeAsync();
                await owner.requestRematchAsync(RematchMode.Regular);
                await guest.rematchAsync();

                await expectNewSpectatorRefusedAsync(harness, lobbyId, 'between games');
                await owner.setReadyStatusAsync(true);
                await guest.setReadyStatusAsync(true);
                await owner.startGameAsync();

                const spectator = await registeredSpectatorAsync(harness, lobbyId);
                await spectator.connectAsync({ spectator: true });
                expect(spectator.gameState).toBeDefined();
                expect((await gamesInProgressAsync(harness)).listed).toEqual([lobbyId]);
            });

            it('refuses a new spectator after a game of a best-of-three, and between its games', async function () {
                const { harness } = contextRef;
                const { owner, guest, lobbyId } = await harness.startLiveGameAsync(loggedIn, loggedIn, { config: premierBestOfThree });
                await guest.concedeAsync();

                await expectNewSpectatorRefusedAsync(harness, lobbyId, 'after the first game');
                await owner.proceedToNextBo3GameAsync();
                await guest.proceedToNextBo3GameAsync();
                await expectNewSpectatorRefusedAsync(harness, lobbyId, 'between games');
            });

            it('turns away a spectator who registered before the end but connects only after it, and forgets the registration', async function () {
                const { harness } = contextRef;
                const { guest, lobbyId } = await harness.startLiveGameAsync();
                const spectator = await registeredSpectatorAsync(harness, lobbyId);
                await guest.concedeAsync();

                await spectator.connectAsync({ spectator: true });

                expect(spectator.isConnected).toBeFalse();
                expect(spectator.connectionErrors).toEqual(['This game has ended']);
                expect(spectator.gameState).toBeUndefined();
                expect(await spectator.hasNoPlaceAsync()).withContext('the registration is forgotten')
                    .toBeTrue();
            });

            it('lets a spectator who was watching at the end back in inside the grace window', async function () {
                const { harness } = contextRef;
                const { owner, guest, lobbyId } = await harness.startLiveGameAsync();
                const spectator = await registeredSpectatorAsync(harness, lobbyId);
                await spectator.connectAsync({ spectator: true });
                await guest.concedeAsync();

                await spectator.disconnectTransportAsync();
                await harness.clock.advanceAsync(10_000);
                await spectator.connectAsync({ spectator: true });

                expect(spectator.isConnected).toBeTrue();
                expect(spectator.gameState.winners).toEqual([owner.spectatorSeat.name]);
            });

            it('opens the game to new spectators, and lists it, again once an undo takes it back into play', async function () {
                const { harness } = contextRef;
                // a Wampa's attack defeats a 30-HP base with 26 damage on it, an end an undo can go back past
                const { lobbyId, player1, player2 } = await harness.startScriptedGameAsync({
                    phase: 'action',
                    player1: { groundArena: ['wampa'] },
                    player2: { base: { card: 'kestro-city', damage: 26 } },
                }, { undoMode: UndoMode.Request });
                await player1.clickCardAsync(player1.cardNamed('Wampa').uuid);
                await player1.clickCardAsync(player1.cardNamed('Kestro City', player2).uuid);
                expect(player1.gameState.winners).toEqual([player1.username]);
                await expectNewSpectatorRefusedAsync(harness, lobbyId, 'after the end');

                // an undo past the end of the game needs the opponent's approval
                await player1.quickUndoAsync();
                await player2.clickButtonAsync('Allow');

                expect(player1.gameState.winners).withContext('the game goes on')
                    .toEqual([]);
                expect((await gamesInProgressAsync(harness)).listed).toEqual([lobbyId]);
                const spectator = await registeredSpectatorAsync(harness, lobbyId);
                await spectator.connectAsync({ spectator: true });
                expect(spectator.gameState).toBeDefined();
            });
        });

        describe('the spectator count', function () {
            /** The number watching, as of the latest game state `client` was sent. */
            function countInGameState(client: TestClient): number {
                return client.gameState.spectatorSummary.count;
            }

            /** How many game states `client` has been sent. */
            function gameStatesSent(client: TestClient): number {
                return client.receivedEvents('gamestate').length;
            }

            it('is sent to the players and the spectator in every game state, including the spectator\'s first', async function () {
                const { harness } = contextRef;
                const { owner, guest, lobbyId } = await harness.startLiveGameAsync();
                const spectator = await registeredSpectatorAsync(harness, lobbyId);

                await spectator.connectAsync({ spectator: true });

                expect(spectator.receivedEvents('gamestate')[0].args[0].spectatorSummary).toEqual({ count: 1 });
                expect(owner.gameState.spectatorSummary).toEqual({ count: 1 });
                expect(guest.gameState.spectatorSummary).toEqual({ count: 1 });
            });

            it('drops when a spectator drops, without waiting for the grace window, and comes back when they return inside it', async function () {
                const { harness } = contextRef;
                const { owner, lobbyId } = await harness.startLiveGameAsync();
                const spectator = await registeredSpectatorAsync(harness, lobbyId);
                await spectator.connectAsync({ spectator: true });
                await harness.clock.advanceAsync(Lobby.SpectatorSummaryPushIntervalMs);

                await spectator.disconnectTransportAsync();
                const countAfterDrop = countInGameState(owner);
                await harness.clock.advanceAsync(10_000);
                await spectator.connectAsync({ spectator: true });
                const countAfterReturn = countInGameState(owner);
                await harness.clock.advanceAsync(20_000);

                expect(countAfterDrop).toBe(0);
                expect(countAfterReturn).toBe(1);
                expect(countInGameState(owner)).withContext('past the grace window')
                    .toBe(1);
            });

            it('stays down for a spectator who drops and stays away past the grace window', async function () {
                const { harness } = contextRef;
                const { owner, lobbyId } = await harness.startLiveGameAsync();
                const spectator = await registeredSpectatorAsync(harness, lobbyId);
                await spectator.connectAsync({ spectator: true });
                await harness.clock.advanceAsync(Lobby.SpectatorSummaryPushIntervalMs);

                await spectator.disconnectTransportAsync();
                await harness.clock.advanceAsync(20_000);
                await owner.sendGameChatAsync('still there?');

                expect(countInGameState(owner)).toBe(0);
            });

            it('combines the changes from a burst of arrivals into one push at the end of the interval', async function () {
                const { harness } = contextRef;
                const { owner, lobbyId } = await harness.startLiveGameAsync();
                const spectators: TestClient[] = [];
                for (let i = 0; i < 3; i++) {
                    spectators.push(await registeredSpectatorAsync(harness, lobbyId));
                }
                const sentBefore = gameStatesSent(owner);

                await spectators[0].connectAsync({ spectator: true });
                const sentForFirstArrival = gameStatesSent(owner) - sentBefore;
                await spectators[1].connectAsync({ spectator: true });
                await spectators[2].connectAsync({ spectator: true });
                await harness.clock.advanceAsync(Lobby.SpectatorSummaryPushIntervalMs - 1);
                const sentWithinInterval = gameStatesSent(owner) - sentBefore;
                await harness.clock.advanceAsync(1);

                expect(sentForFirstArrival).withContext('the first arrival is pushed at once')
                    .toBe(1);
                expect(sentWithinInterval).withContext('later arrivals wait for the interval to end')
                    .toBe(1);
                expect(gameStatesSent(owner) - sentBefore).toBe(2);
                expect(countInGameState(owner)).toBe(3);
                expect(spectators[2].gameState.spectatorSummary).toEqual({ count: 3 });
            });

            it('is in the players\' lobby state, and drops when a spectator leaves', async function () {
                const { harness } = contextRef;
                const { owner, lobbyId } = await harness.startLiveGameAsync();
                const spectator = await registeredSpectatorAsync(harness, lobbyId);
                await spectator.connectAsync({ spectator: true });
                // any lobby command makes the lobby send its state again
                await owner.typingStateAsync(false);
                const countWhileWatching = owner.lobbyState.spectatorCount;

                await spectator.manualDisconnectAsync();
                await owner.typingStateAsync(false);

                expect(countWhileWatching).toBe(1);
                expect(owner.lobbyState.spectatorCount).toBe(0);
            });

            it('is pushed to the players in the lobby state between the games of a rematch', async function () {
                const { harness } = contextRef;
                const { owner, guest, lobbyId } = await harness.startLiveGameAsync();
                const spectator = await registeredSpectatorAsync(harness, lobbyId);
                await spectator.connectAsync({ spectator: true });
                await guest.concedeAsync();
                await owner.requestRematchAsync(RematchMode.Regular);
                await guest.rematchAsync();
                await harness.clock.advanceAsync(Lobby.SpectatorSummaryPushIntervalMs);

                await spectator.disconnectTransportAsync();
                const countAfterDrop = owner.lobbyState.spectatorCount;
                await harness.clock.advanceAsync(Lobby.SpectatorSummaryPushIntervalMs);
                await spectator.connectAsync({ spectator: true });

                expect(countAfterDrop).toBe(0);
                expect(owner.lobbyState.spectatorCount).toBe(1);
                expect(guest.lobbyState.spectatorCount).toBe(1);
            });
        });
    });
});

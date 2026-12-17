import { RematchMode } from '../../../../server/game/core/Constants';
import { Lobby } from '../../../../server/gamenode/Lobby';
import { mintSessionToken, signInClaims } from '../../../helpers/server/AuthTokens';
import { premierBestOfThree } from '../../../helpers/server/MatchConfigs';
import { serverIntegration } from '../../../helpers/server/ServerIntegrationHelper';
import type { ITestClientOptions } from '../../../helpers/server/TestClient';

const loggedIn: ITestClientOptions = { authenticated: true };

/**
 * Where a newly connected socket is sent (`GameServer.onConnectionAsync`), and what a socket the server cannot
 * place is told. A socket goes to the lobby the server has its user down for, or the lobby its link names, or
 * the queue; one that fits none of them is refused. The refactor-readiness checklist names each branch (C-rows).
 */
describe('Socket connection routing', function () {
    serverIntegration(function (contextRef) {
        describe('the handshake', function () {
            it('refuses an anonymous socket whose user query is not JSON', async function () {
                const client = contextRef.harness.createClient();

                const result = await client.attemptConnectAsync({ user: '{not json' });

                expect(result).toEqual({ connected: false, errorMessage: 'Authentication error' });
            });

            it('tells a socket whose lobby field is missing or unreadable to try again, and disconnects it', async function () {
                // the real client always sends `{"lobbyId":...}`, the id being a lobby's or null
                const unreadable: (string | null)[] = [null, 'not json', 'null', '[]', '"a lobby"', JSON.stringify({ lobbyId: 42 })];

                for (const lobby of unreadable) {
                    const client = contextRef.harness.createClient();

                    await client.connectAsync({ lobby });

                    expect(client.connectionErrors).withContext(String(lobby))
                        .toEqual(['Connection error, please try again']);
                    expect(client.isConnected).withContext(String(lobby))
                        .toBeFalse();
                }
            });

            it('settles who a socket is for good: an `authenticate` event naming another account changes nothing', async function () {
                const { harness } = contextRef;
                const { owner, guest } = await harness.createLobbyWithGuestAsync({}, loggedIn, { isPrivate: true });
                const otherAccount = harness.db.seedAccount();

                // no client sends this event
                await guest.socket.simulateClientEmit('authenticate', mintSessionToken(signInClaims(otherAccount)));
                await guest.sendChatMessageAsync('still me');
                await owner.sendChatMessageAsync('and me');

                expect(owner.lobbyChatFrom(guest)).toEqual(['still me']);
                expect(guest.lobbyChatFrom(owner)).toEqual(['and me']);
            });
        });

        describe('a user the server has down for a lobby', function () {
            it('disconnects a registered spectator who connects as a player', async function () {
                const { harness } = contextRef;
                const { lobbyId } = await harness.startLiveGameAsync();
                const spectator = harness.createClient(loggedIn);
                expect((await spectator.spectateGameAsync(lobbyId)).status).toBe(200);

                await spectator.connectAsync();

                expect(spectator.isConnected).toBeFalse();
                expect(spectator.lobbyState).toBeUndefined();
                expect(spectator.gameState).toBeUndefined();
            });

            it('tells a joiner whose lobby has closed that it no longer exists, and forgets the seat', async function () {
                const { harness } = contextRef;
                const owner = await harness.openLobbyAsync();
                const joiner = harness.createClient();
                expect((await joiner.joinLobbyAsync(owner.lobbyId)).status).toBe(200);

                // the owner leaves before the joiner's socket arrives, which empties the lobby and removes it
                await owner.manualDisconnectAsync();
                await joiner.connectAsync();

                expect(joiner.connectionErrors).toEqual(['Lobby does not exist']);
                expect(joiner.isConnected).toBeFalse();
                expect(await joiner.hasNoPlaceAsync()).withContext('the seat is forgotten')
                    .toBeTrue();
            });

            it('tells the second of two joiners who raced for the last seat that the lobby is full, and disconnects them', async function () {
                const { harness } = contextRef;
                const owner = await harness.openLobbyAsync();
                const first = harness.createClient();
                const second = harness.createClient();

                // seats are taken when a socket connects, so both joiners pass the HTTP check
                expect((await first.joinLobbyAsync(owner.lobbyId)).status).toBe(200);
                expect((await second.joinLobbyAsync(owner.lobbyId)).status).toBe(200);
                await first.connectAsync();
                await second.connectAsync();

                expect(second.connectionErrors).toEqual(['Lobby is full']);
                expect(second.isConnected).toBeFalse();
                expect(owner.lobbyState.users.map((user: { id: string }) => user.id)).toEqual([owner.id, first.id]);
                expect(await second.hasNoPlaceAsync()).withContext('the seat is forgotten')
                    .toBeTrue();
            });

            it('tells a joiner whose lobby has had a game since they joined it that it is not open to join, disconnects them, and forgets the seat', async function () {
                const { harness } = contextRef;
                const owner = await harness.openLobbyAsync();
                const joiner = harness.createClient();
                const guest = harness.createClient();

                // before the joiner's socket arrives, another joiner takes the seat, plays a game and leaves
                expect((await joiner.joinLobbyAsync(owner.lobbyId)).status).toBe(200);
                expect((await guest.joinLobbyAsync(owner.lobbyId)).status).toBe(200);
                await guest.connectAsync();
                expect((await guest.changeDeckAsync(owner.lobbyId, harness.decklists.validDecklist())).status).toBe(200);
                await owner.setReadyStatusAsync(true);
                await guest.setReadyStatusAsync(true);
                await owner.startGameAsync();
                await guest.manualDisconnectAsync();
                expect(owner.gameState.winners).withContext('the game ended when the guest left')
                    .toEqual([owner.username]);

                await joiner.connectAsync();

                expect(joiner.connectionErrors).toEqual(['Lobby is not open to join']);
                expect(joiner.isConnected).toBeFalse();
                expect(owner.lobbyState.users.map((user: { id: string }) => user.id)).toEqual([owner.id]);
                expect(await joiner.hasNoPlaceAsync()).withContext('the seat is forgotten')
                    .toBeTrue();
            });

            it('tells a player whose seat could not be set up, and disconnects them', async function () {
                const { harness } = contextRef;
                const owner = await harness.openLobbyAsync();
                const joiner = harness.createClient();
                expect((await joiner.joinLobbyAsync(owner.lobbyId)).status).toBe(200);
                spyOn(Lobby.prototype, 'addLobbyUserAsync').and.rejectWith(new Error('seat set-up failed'));

                await joiner.connectAsync();

                expect(joiner.connectionErrors).toEqual(['Error connecting to lobby']);
                expect(joiner.isConnected).toBeFalse();
                expect(await joiner.hasNoPlaceAsync()).withContext('the seat is forgotten')
                    .toBeTrue();
            });
        });

        describe('a socket carrying a lobby link', function () {
            it('is disconnected, and told nothing, when the lobby does not exist', async function () {
                const client = contextRef.harness.createClient();

                await client.connectAsync({ lobbyId: 'no-such-lobby' });

                expect(client.isConnected).toBeFalse();
                expect(client.receivedEvents()).toEqual([]);
            });

            it('is disconnected, and told nothing, when the lobby is full', async function () {
                const { harness } = contextRef;
                const { owner, guest, lobbyId } = await harness.createLobbyWithGuestAsync({}, {}, { isPrivate: true });
                const latecomer = harness.createClient();

                await latecomer.connectAsync({ lobbyId });

                expect(latecomer.isConnected).toBeFalse();
                expect(latecomer.receivedEvents()).toEqual([]);
                expect(owner.lobbyState.users.map((user: { id: string }) => user.id)).toEqual([owner.id, guest.id]);
            });

            it('is disconnected, and told nothing, when the lobby\'s game has started, even with a seat free', async function () {
                const { harness } = contextRef;
                const { guest, lobbyId } = await harness.startLiveGameAsync({}, {}, { isPrivate: true });
                await guest.manualDisconnectAsync();
                const latecomer = harness.createClient();

                await latecomer.connectAsync({ lobbyId });

                expect(latecomer.isConnected).toBeFalse();
                expect(latecomer.receivedEvents()).toEqual([]);
                expect(await latecomer.hasNoPlaceAsync()).withContext('the link gave no seat')
                    .toBeTrue();
            });

            it('is disconnected, and told nothing, between the games of a rematch, even with a seat free', async function () {
                const { harness } = contextRef;
                const { owner, guest, lobbyId } = await harness.startLiveGameAsync({}, {}, { isPrivate: true });
                await guest.concedeAsync();
                await guest.requestRematchAsync(RematchMode.Regular);
                await owner.rematchAsync();
                await guest.manualDisconnectAsync();
                expect(owner.lobbyState.gameOngoing).withContext('between games')
                    .toBeFalse();
                const latecomer = harness.createClient();

                await latecomer.connectAsync({ lobbyId });

                expect(latecomer.isConnected).toBeFalse();
                expect(latecomer.receivedEvents()).toEqual([]);
                expect(owner.lobbyState.users.map((user: { id: string }) => user.id)).toEqual([owner.id]);
            });

            it('is told to try again, and disconnected, when its seat could not be set up', async function () {
                const { harness } = contextRef;
                const owner = await harness.openLobbyAsync({}, { isPrivate: true });
                const guest = harness.createClient();
                spyOn(Lobby.prototype, 'addLobbyUserAsync').and.rejectWith(new Error('seat set-up failed'));

                await guest.connectAsync({ lobbyId: owner.lobbyId });

                expect(guest.connectionErrors).toEqual(['Connection error, please try again']);
                expect(guest.isConnected).toBeFalse();
                expect(owner.lobbyState.users.map((user: { id: string }) => user.id)).toEqual([owner.id]);
            });

            it('takes a user the server has down for another lobby back to that lobby, ignoring the link', async function () {
                const { harness } = contextRef;
                const { owner, lobbyId } = await harness.createLobbyWithGuestAsync();
                const otherLobby = await harness.openLobbyAsync();

                await owner.connectAsync({ lobbyId: otherLobby.lobbyId });

                expect(owner.lobbyId).toBe(lobbyId);
                expect(otherLobby.lobbyState.users.map((user: { id: string }) => user.id)).toEqual([otherLobby.id]);
            });

            it('tells an anonymous user they must log in to join a public best-of-three lobby, and disconnects them', async function () {
                const { harness } = contextRef;
                const owner = await harness.openLobbyAsync(loggedIn, { config: premierBestOfThree });
                const anonymous = harness.createClient();

                await anonymous.connectAsync({ lobbyId: owner.lobbyId });

                expect(anonymous.connectionErrors).toEqual(['You must be logged in to join a public best of three lobby']);
                expect(anonymous.isConnected).toBeFalse();
                expect(owner.lobbyState.users.map((user: { id: string }) => user.id)).toEqual([owner.id]);
            });
        });
    });
});

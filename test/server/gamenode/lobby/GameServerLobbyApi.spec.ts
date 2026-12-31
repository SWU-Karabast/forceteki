import { CardPool, GamesToWinMode, RematchMode, SwuGameFormat } from '../../../../server/game/core/Constants';
import { Lobby } from '../../../../server/gamenode/Lobby';
import { DeckValidationFailureReason } from '../../../../server/utils/deck/DeckInterfaces';
import { premierBestOfOne } from '../../../helpers/server/MatchConfigs';
import { serverIntegration } from '../../../helpers/server/ServerIntegrationHelper';
import type { ServerTestHarness } from '../../../helpers/server/ServerTestHarness';

/**
 * The lobby routes over HTTP: creating a custom lobby, listing the open ones, joining one, and choosing a deck in it.
 * These were the suite's first specs; they assert on the API's responses rather than on the server's internal maps.
 * Where a socket connects is covered by `SocketConnectionRouting`, and a lobby's life after that by `LobbyLifecycle`.
 */
describe('GameServer lobby API', function () {
    serverIntegration(function (contextRef) {
        let harness: ServerTestHarness;
        beforeEach(function () {
            harness = contextRef.harness;
        });

        function createLobbyBody(overrides: Record<string, unknown> = {}) {
            return {
                user: harness.anonymousUser(),
                deck: harness.decklists.validDecklist(),
                lobbyName: harness.uniqueLobbyName(),
                ...premierBestOfOne,
                isPrivate: false,
                ...overrides,
            };
        }

        describe('POST /api/create-lobby', function () {
            it('creates a lobby for an anonymous user with a valid deck', async function () {
                const response = await harness.api
                    .post('/api/create-lobby')
                    .send(createLobbyBody());

                expect(response.status).toBe(200);
                expect(response.body.success).toBe(true);
            });

            it('uses distinct deterministic lobby names even when random text would fail profanity validation', async function () {
                spyOn(Math, 'random').and.returnValue(Number.parseInt('fat22a', 36) / (36 ** 6));
                const lobbyNames = [harness.uniqueLobbyName(), harness.uniqueLobbyName()];

                expect(lobbyNames).toEqual(['test-lobby-1', 'test-lobby-2']);

                // each owner connects, as a real one does, so the lobby is open for others to find
                for (const lobbyName of lobbyNames) {
                    await harness.openLobbyAsync({}, { lobbyName });
                }

                const response = await harness.api.get('/api/available-lobbies');

                expect(response.status).toBe(200);
                expect(response.body.map((lobby) => lobby.name).sort()).toEqual(lobbyNames);
            });

            it('rejects a deck that is too small to be legal', async function () {
                const response = await harness.api
                    .post('/api/create-lobby')
                    .send(createLobbyBody({ deck: harness.decklists.undersizedDecklist() }));

                expect(response.status).toBe(400);
                expect(response.body.success).toBe(false);
                expect(response.body.errors).toBeDefined();
            });

            // an unrecognised format, and the other fields of the match configuration: `protocol/MatchConfiguration`

            it('refuses to let a user create a second lobby while already in one', async function () {
                const user = harness.anonymousUser();

                const first = await harness.api
                    .post('/api/create-lobby')
                    .send(createLobbyBody({ user }));
                expect(first.status).toBe(200);

                const second = await harness.api
                    .post('/api/create-lobby')
                    .send(createLobbyBody({ user }));

                expect(second.status).toBe(403);
                expect(second.body.success).toBe(false);
            });

            describe('when the owner does not connect', function () {
                it(`lets the lobby and the owner's seat go ${Lobby.OwnerConnectWindowMs / 1000} seconds after it was made`, async function () {
                    const owner = await harness.openLobbyAsync({}, { connect: false });

                    // nobody but the owner can see a lobby that is not listed, so this reads the server's count of lobbies
                    await harness.clock.advanceToDeadlineAsync(Lobby.OwnerConnectWindowMs, {
                        justBefore: () => expect(harness.server.lobbyCount).toBe(1),
                        atDeadline: () => expect(harness.server.lobbyCount).toBe(0),
                    });

                    expect(await owner.hasNoPlaceAsync()).withContext('the seat went with the lobby')
                        .toBeTrue();
                });

                it('keeps the lobby for a player who came by its link, who becomes its owner', async function () {
                    const owner = await harness.openLobbyAsync({}, { isPrivate: true, connect: false });
                    // the link the owner's client would have shown them; it is the lobby's id, which only the server holds until then
                    const lobbyId = harness.server.getUserLobbyId(owner.id);
                    const guest = harness.createClient();
                    await guest.connectAsync({ lobbyId });

                    await harness.clock.advanceAsync(Lobby.OwnerConnectWindowMs);

                    expect(guest.lobbyState.users.map((user: { id: string }) => user.id)).toEqual([guest.id]);
                    expect(guest.lobbyState.lobbyOwnerId).toBe(guest.id);
                });

                it('seats an owner who connects just inside that time, and keeps the lobby', async function () {
                    const owner = await harness.openLobbyAsync({}, { connect: false });

                    await harness.clock.advanceAsync(Lobby.OwnerConnectWindowMs - 1);
                    await owner.connectAsync();
                    await harness.clock.advanceAsync(Lobby.OwnerConnectWindowMs);

                    expect(owner.isConnected).toBeTrue();
                    expect(owner.lobbyState.users.map((user: { id: string }) => user.id)).toEqual([owner.id]);
                    expect(owner.receivedEvents('connection_error')).toEqual([]);
                });
            });
        });

        describe('GET /api/available-lobbies', function () {
            it('advertises a newly created public lobby with its configuration and host', async function () {
                const lobbyName = harness.uniqueLobbyName();
                await harness.openLobbyAsync({}, { lobbyName });

                const response = await harness.api.get('/api/available-lobbies');
                expect(response.status).toBe(200);

                const lobby = response.body.find((entry) => entry.name === lobbyName);
                expect(lobby).toBeDefined();
                expect(lobby.format).toBe(SwuGameFormat.Premier);
                expect(lobby.cardPool).toBe(CardPool.Current);
                expect(lobby.gamesToWinMode).toBe(GamesToWinMode.BestOfOne);
                expect(lobby.host).not.toBeNull();
            });

            it('advertises a lobby only once its owner has connected to it', async function () {
                const lobbyName = harness.uniqueLobbyName();
                const owner = await harness.openLobbyAsync({}, { lobbyName, connect: false });
                const beforeConnecting = await owner.findAvailableLobbyAsync((lobby) => lobby.name === lobbyName);

                await owner.connectAsync();

                expect(beforeConnecting).toBeUndefined();
                expect(await owner.findAvailableLobbyAsync((lobby) => lobby.name === lobbyName)).toBeDefined();
            });

            it('does not advertise a private lobby', async function () {
                const lobbyName = harness.uniqueLobbyName();

                const created = await harness.api
                    .post('/api/create-lobby')
                    .send(createLobbyBody({ lobbyName, isPrivate: true }));
                expect(created.status).toBe(200);

                const response = await harness.api.get('/api/available-lobbies');

                expect(response.body.some((lobby) => lobby.name === lobbyName)).toBe(false);
            });

            it('does not advertise a lobby between games, after a rematch, though a seat is free', async function () {
                const { owner, guest, lobbyId } = await harness.startLiveGameAsync();
                await guest.concedeAsync();
                await guest.requestRematchAsync(RematchMode.Regular);
                await owner.rematchAsync();
                await guest.manualDisconnectAsync();
                expect(owner.lobbyState.users.map((user: { id: string }) => user.id)).withContext('the guest has left')
                    .toEqual([owner.id]);

                const response = await harness.api.get('/api/available-lobbies');

                expect(response.body.some((lobby) => lobby.id === lobbyId)).toBe(false);
            });
        });

        describe('POST /api/join-lobby', function () {
            it('returns 404 for a lobby that does not exist', async function () {
                const response = await harness.api
                    .post('/api/join-lobby')
                    .send({ lobbyId: 'no-such-lobby', user: harness.anonymousUser() });

                expect(response.status).toBe(404);
                expect(response.body.success).toBe(false);
            });

            it('refuses a lobby whose two seats are taken', async function () {
                const { lobbyId } = await harness.createLobbyWithGuestAsync();
                const latecomer = harness.createClient();

                const response = await latecomer.joinLobbyAsync(lobbyId);

                expect(response.status).toBe(400);
                expect(response.body).toEqual({ success: false, message: 'Lobby is full' });
            });

            it('answers for a private lobby as for one that does not exist, since a private lobby is joined by its link', async function () {
                const owner = await harness.openLobbyAsync({}, { isPrivate: true });

                const response = await harness.createClient().joinLobbyAsync(owner.lobbyId);

                expect(response.status).toBe(404);
                expect(response.body).toEqual({ success: false, message: 'Lobby not found' });
            });

            it('refuses a lobby whose game has ended, though a seat is free', async function () {
                const { guest, lobbyId } = await harness.startLiveGameAsync();
                await guest.manualDisconnectAsync();

                const response = await harness.createClient().joinLobbyAsync(lobbyId);

                expect(response.status).toBe(400);
                expect(response.body).toEqual({ success: false, message: 'Lobby is not open to join' });
            });

            it('refuses a lobby between games, after a rematch, though a seat is free', async function () {
                const { owner, guest, lobbyId } = await harness.startLiveGameAsync();
                await guest.concedeAsync();
                await guest.requestRematchAsync(RematchMode.Regular);
                await owner.rematchAsync();
                await guest.manualDisconnectAsync();
                expect(owner.lobbyState.users.map((user: { id: string }) => user.id)).withContext('the guest has left')
                    .toEqual([owner.id]);

                const response = await harness.createClient().joinLobbyAsync(lobbyId);

                expect(response.status).toBe(400);
                expect(response.body).toEqual({ success: false, message: 'Lobby is not open to join' });
            });
        });

        describe('POST /api/lobby/:lobbyId/change-deck', function () {
            it('refuses a deck whose deck and sideboard together hold more copies of a card than the format allows, so no move between them can exceed it', async function () {
                const owner = await harness.openLobbyAsync();
                const deckBefore = owner.ownLobbyEntry.deck;
                const decklist = harness.decklists.validDecklist();
                const [card, ...otherCards] = decklist.deck;

                const response = await owner.changeDeckAsync(owner.lobbyId, {
                    ...decklist,
                    deck: [{ ...card, count: 3 }, ...otherCards],
                    sideboard: [{ id: card.id, count: 1 }],
                });

                const errors = { [DeckValidationFailureReason.TooManyCopiesOfCard]: [jasmine.objectContaining({ maxCopies: 3, actualCopies: 4 })] };
                expect(response.status).toBe(200);
                expect(response.body.importDeckErrors).toEqual(errors);
                expect(owner.ownLobbyEntry.importDeckErrors).toEqual(errors);
                expect(owner.ownLobbyEntry.deck).withContext('the owner keeps the deck they had')
                    .toEqual(deckBefore);
            });

            it('refuses another deck from a player who is ready, until they no longer are', async function () {
                const { owner, guest, lobbyId } = await harness.createLobbyWithGuestAsync({}, {}, { isPrivate: true });
                const deckBefore = owner.ownLobbyEntry.deck;
                // one card too few in the deck, which a custom lobby takes, since its player can still move the card back
                const { deck: [card, ...otherCards], ...restOfDecklist } = harness.decklists.validDecklist();
                const decklist = {
                    ...restOfDecklist,
                    deck: [{ ...card, count: card.count - 1 }, ...otherCards],
                    sideboard: [{ id: card.id, count: 1 }],
                };
                await owner.setReadyStatusAsync(true);

                const refused = await owner.changeDeckAsync(lobbyId, decklist);

                expect(refused.status).toBe(400);
                expect(refused.body).toEqual({ success: false, error: 'Changing decks is not allowed while ready' });

                // a refused deck sends no lobby state, so a change of the other player's sends everyone the lobby state again
                await guest.setReadyStatusAsync(true);
                expect(owner.ownLobbyEntry.ready).toBeTrue();
                expect(owner.ownLobbyEntry.deck).withContext('the owner keeps the deck they readied with')
                    .toEqual(deckBefore);

                await owner.setReadyStatusAsync(false);
                expect((await owner.changeDeckAsync(lobbyId, decklist)).status).toBe(200);
                expect(owner.ownLobbyEntry.deck).not.toEqual(deckBefore);
            });
        });
    });
});

import { GamesToWinMode } from '../../../../server/game/core/Constants';
import { queueFormatKeys } from '../../../../server/gamenode/QueueHandler';
import { premierBestOfOne } from '../../../helpers/server/MatchConfigs';
import { expectMatched, queueClientAsync } from '../../../helpers/server/QueueClients';
import { serverIntegration } from '../../../helpers/server/ServerIntegrationHelper';

/**
 * The match configuration a client sends to `create-lobby` and `enter-queue`: that each field is checked on both routes
 * (the protocol-surface area's row P10), and that each queue the server lists can be played (P11). The combinations the
 * queue refuses are in `GameServerMatchmaking`, and an unknown format on `create-lobby` in `GameServerLobbyApi`.
 *
 * TODO (open finding #3, the protocol-surface area's step d): `create-lobby` should answer a missing or unknown best-of mode,
 * and a missing lobby name or one that is not a string, with a 400 naming the field, and refuse the combinations outside
 * the server's own table of lobbies (decision 1), one spec each.
 */
describe('Match configuration', function () {
    serverIntegration(function (contextRef) {
        describe('a field the server does not know', function () {
            it('is refused by create-lobby: the card pool', async function () {
                const { harness } = contextRef;
                const client = harness.createClient();

                const response = await client.requestAsync('post', '/api/create-lobby', {
                    ...premierBestOfOne,
                    cardPool: 'everything',
                    deck: harness.decklists.validDecklist(),
                    lobbyName: harness.uniqueLobbyName(),
                    isPrivate: true,
                });

                expect(response.status).toBe(400);
                expect(response.body).toEqual({ success: false, message: 'Invalid card pool \'everything\'' });
            });

            it('is refused by create-lobby: a lobby name over 100 characters', async function () {
                const { harness } = contextRef;
                const client = harness.createClient();

                const response = await client.requestAsync('post', '/api/create-lobby', {
                    ...premierBestOfOne,
                    deck: harness.decklists.validDecklist(),
                    lobbyName: 'x'.repeat(101),
                });

                expect(response.status).toBe(400);
                expect(response.body).toEqual({ success: false, message: 'Lobby name is too long, max 100 characters' });
            });

            it('is refused by enter-queue: the format', async function () {
                const { harness } = contextRef;
                const client = harness.createClient();

                const response = await client.requestAsync('post', '/api/enter-queue', {
                    ...premierBestOfOne,
                    format: 'sealed',
                    deck: harness.decklists.validDecklist(),
                });

                expect(response.status).toBe(400);
                expect(response.body).toEqual({ success: false, message: 'Invalid game format \'sealed\'' });
            });

            it('is refused by enter-queue: the card pool', async function () {
                const { harness } = contextRef;
                const client = harness.createClient();

                const response = await client.requestAsync('post', '/api/enter-queue', {
                    ...premierBestOfOne,
                    cardPool: 'everything',
                    deck: harness.decklists.validDecklist(),
                });

                expect(response.status).toBe(400);
                expect(response.body).toEqual({ success: false, message: 'Invalid card pool \'everything\'' });
            });
        });

        describe('each queue the server lists', function () {
            for (const queue of queueFormatKeys) {
                it(`matches two players in ${queue.format} / ${queue.cardPool} / ${queue.gamesToWinMode}`, async function () {
                    const { harness } = contextRef;
                    // only signed-in players may queue for a best-of-three match
                    const options = { authenticated: queue.gamesToWinMode === GamesToWinMode.BestOfThree };

                    const player1 = await queueClientAsync(harness, undefined, options, queue);
                    const player2 = await queueClientAsync(harness, undefined, options, queue);

                    expectMatched(player1, player2);
                    expect(player1.lobbyState.gameFormat).toBe(queue.format);
                    expect(player1.lobbyState.cardPool).toBe(queue.cardPool);
                    expect(player1.lobbyState.winHistory.gamesToWinMode).toBe(queue.gamesToWinMode);
                });
            }
        });
    });
});

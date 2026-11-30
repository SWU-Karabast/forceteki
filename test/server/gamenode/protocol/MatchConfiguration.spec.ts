import { CardPool, GamesToWinMode, SwuGameFormat } from '../../../../server/game/core/Constants';
import { lobbyFormatKeys, queueFormatKeys } from '../../../../server/gamenode/MatchConfigurations';
import { premierBestOfOne } from '../../../helpers/server/MatchConfigs';
import { expectMatched, queueClientAsync } from '../../../helpers/server/QueueClients';
import { serverIntegration } from '../../../helpers/server/ServerIntegrationHelper';

/** Every format and card pool `create-lobby` refuses, with any best-of mode: those its table of lobbies does not list. */
const formatsAndPoolsWithNoLobby = Object.values(SwuGameFormat).flatMap((format) => Object.values(CardPool)
    .filter((cardPool) => !lobbyFormatKeys.some((lobby) => lobby.format === format && lobby.cardPool === cardPool))
    .map((cardPool) => ({ format, cardPool })));

/**
 * The match configuration a client sends to `create-lobby` and `enter-queue`: that each field is checked on both routes
 * (the protocol-surface area's row P10), and that each route allows exactly the combinations of format, card pool and
 * best-of mode its table lists (P11). The combinations the queue refuses are in `GameServerMatchmaking`, an unknown format
 * on `create-lobby` in `GameServerLobbyApi`, and the feature flag a Faux Suns lobby also needs in `FeatureFlags`.
 */
describe('Match configuration', function () {
    serverIntegration(function (contextRef) {
        describe('a field the server cannot use', function () {
            const createLobbyRefusals: { field: string; body: Record<string, unknown>; message: string }[] = [
                { field: 'an unknown card pool', body: { cardPool: 'everything' }, message: 'Invalid card pool \'everything\'' },
                { field: 'an unknown best-of mode', body: { gamesToWinMode: 'bestOfFive' }, message: 'Invalid games to win mode \'bestOfFive\'' },
                { field: 'no best-of mode', body: { gamesToWinMode: undefined }, message: 'Invalid games to win mode \'undefined\'' },
                { field: 'no lobby name', body: { lobbyName: undefined }, message: 'Invalid lobby name' },
                { field: 'a lobby name that is not a string', body: { lobbyName: 5 }, message: 'Invalid lobby name' },
                { field: 'a lobby name over 100 characters', body: { lobbyName: 'x'.repeat(101) }, message: 'Lobby name is too long, max 100 characters' },
            ];
            for (const refusal of createLobbyRefusals) {
                it(`is refused by create-lobby: ${refusal.field}`, async function () {
                    const { harness } = contextRef;
                    const client = harness.createClient();

                    const response = await client.requestAsync('post', '/api/create-lobby', {
                        ...premierBestOfOne,
                        deck: harness.decklists.validDecklist(),
                        lobbyName: harness.uniqueLobbyName(),
                        isPrivate: true,
                        ...refusal.body,
                    });

                    expect(response.status).toBe(400);
                    expect(response.body).toEqual({ success: false, message: refusal.message });
                });
            }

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

        describe('each lobby the server lists', function () {
            // a Faux Suns lobby also needs its feature flag, which `FeatureFlags` turns on to create one
            for (const lobby of lobbyFormatKeys.filter((configuration) => configuration.format !== SwuGameFormat.FauxSuns)) {
                it(`can be created: ${lobby.format} / ${lobby.cardPool} / ${lobby.gamesToWinMode}`, async function () {
                    const { harness } = contextRef;

                    const owner = await harness.openLobbyAsync({}, { isPrivate: true, config: lobby, deck: harness.decklists.validDecklist(lobby) });

                    expect(owner.lobbyState.gameFormat).toBe(lobby.format);
                    expect(owner.lobbyState.cardPool).toBe(lobby.cardPool);
                    expect(owner.lobbyState.winHistory.gamesToWinMode).toBe(lobby.gamesToWinMode);
                });
            }
        });

        describe('a lobby the server does not list', function () {
            for (const { format, cardPool } of formatsAndPoolsWithNoLobby) {
                it(`is refused by create-lobby: ${format} / ${cardPool}`, async function () {
                    const { harness } = contextRef;
                    const client = harness.createClient();

                    const response = await client.createLobbyAsync({
                        format,
                        cardPool,
                        gamesToWinMode: GamesToWinMode.BestOfOne,
                        deck: harness.decklists.validDecklist(),
                        lobbyName: harness.uniqueLobbyName(),
                        isPrivate: true,
                    });

                    expect(response.status).toBe(400);
                    expect(response.body).toEqual({ success: false, message: 'A lobby cannot be created for that format, card pool and best-of mode' });
                });
            }
        });
    });
});

import { CardPool, GamesToWinMode, SwuGameFormat } from '../../../../server/game/core/Constants';
import type { IQueueFormatKey } from '../../../../server/gamenode/QueueHandler';
import { UnitTestCardDataGetter } from '../../../../server/utils/cardData/UnitTestCardDataGetter';
import { DeckValidator } from '../../../../server/utils/deck/DeckValidator';
import { hasTestDecklistLeadersAndBase } from '../../../../server/utils/deck/TestDecklistBuilder';
import { premierBestOfOne } from '../../../helpers/server/MatchConfigs';
import { expectMatched, queueClientAsync } from '../../../helpers/server/QueueClients';
import { serverIntegration } from '../../../helpers/server/ServerIntegrationHelper';

/** Every combination of format, card pool and best-of mode a table allows, written out for a spec to check against. */
function combinations(table: { format: SwuGameFormat; cardPools: CardPool[]; gamesToWinModes: GamesToWinMode[] }[]): IQueueFormatKey[] {
    return table.flatMap(({ format, cardPools, gamesToWinModes }) =>
        cardPools.flatMap((cardPool) => gamesToWinModes.map((gamesToWinMode) => ({ format, cardPool, gamesToWinMode }))));
}

const bothModes = [GamesToWinMode.BestOfOne, GamesToWinMode.BestOfThree];

/**
 * The queues there are to be, as the protocol-surface area's decision 1 has them: the client's `QueueFormatConfigs`, with
 * the next set's pool listed for every format all year, so that a preview season needs only the client's change.
 */
const expectedQueues = combinations([
    { format: SwuGameFormat.Premier, cardPools: [CardPool.Current, CardPool.NextSet], gamesToWinModes: bothModes },
    { format: SwuGameFormat.Eternal, cardPools: [CardPool.Current, CardPool.NextSet], gamesToWinModes: bothModes },
    { format: SwuGameFormat.Limited, cardPools: [CardPool.Current, CardPool.NextSet], gamesToWinModes: [GamesToWinMode.BestOfOne] },
]);

/** The lobbies there are to be, as decision 1 has them: the client's `LobbyFormatConfigs`, with the next set's pool likewise. */
const expectedLobbies = combinations([
    { format: SwuGameFormat.Premier, cardPools: [CardPool.Current, CardPool.NextSet], gamesToWinModes: bothModes },
    { format: SwuGameFormat.Eternal, cardPools: [CardPool.Current, CardPool.NextSet], gamesToWinModes: bothModes },
    { format: SwuGameFormat.Open, cardPools: [CardPool.Unlimited], gamesToWinModes: bothModes },
    { format: SwuGameFormat.Limited, cardPools: [CardPool.Current, CardPool.NextSet, CardPool.Unlimited], gamesToWinModes: bothModes },
    { format: SwuGameFormat.FauxSuns, cardPools: [CardPool.Unlimited], gamesToWinModes: bothModes },
]);

/**
 * Whether Limited's next-set pool has a deck to play: a Limited set is in preview, and its cards revealed so far include a
 * leader and a base. Read from the local card data only to choose which of the two states a spec checks: otherwise deck
 * validation refuses every deck for the pool (decided 2026-12-01: listed all year anyway).
 */
function canPlayLimitedNextSet(): boolean {
    const cardDataGetter = new UnitTestCardDataGetter('test/json');
    const allCardsData = cardDataGetter.cardIds.map((cardId) => cardDataGetter.getCardSync(cardId));
    const deckValidator = DeckValidator.createForTesting(allCardsData, cardDataGetter.setCodeMap);
    return hasTestDecklistLeadersAndBase(deckValidator, SwuGameFormat.Limited, CardPool.NextSet);
}

const isLimitedNextSetPlayable = canPlayLimitedNextSet();

/**
 * Whether no deck can be played in this combination right now, though the tables list it: Limited outside a preview, or
 * early in one, before the set's first leader and base are revealed.
 */
function hasNoDeckToPlay({ format, cardPool }: IQueueFormatKey): boolean {
    return format === SwuGameFormat.Limited && cardPool === CardPool.NextSet && !isLimitedNextSetPlayable;
}

/** Every combination of format, card pool and best-of mode `expected` does not list. */
function combinationsNotIn(expected: IQueueFormatKey[]): IQueueFormatKey[] {
    return Object.values(SwuGameFormat).flatMap((format) => Object.values(CardPool).flatMap((cardPool) => Object.values(GamesToWinMode)
        .map((gamesToWinMode) => ({ format, cardPool, gamesToWinMode }))))
        .filter((candidate) => !expected.some((listed) =>
            listed.format === candidate.format && listed.cardPool === candidate.cardPool && listed.gamesToWinMode === candidate.gamesToWinMode));
}

const describeCombination = ({ format, cardPool, gamesToWinMode }: IQueueFormatKey) => `${format} / ${cardPool} / ${gamesToWinMode}`;

/**
 * The match configuration a client sends to `create-lobby` and `enter-queue`: that each field is checked (the
 * protocol-surface area's row P10), and that each route allows exactly the combinations of format, card pool and best-of
 * mode decision 1 has for it, and refuses every other (P11). The tables are written out here rather than read from the
 * server, so a change to either table fails a spec until decision 1 is changed with it. A Faux Suns lobby also needs its
 * feature flag, so `FeatureFlags` creates those. Outside a Limited preview, Limited's next-set pool has no set, so its
 * specs check instead that the table lets it through and deck validation refuses the deck.
 */
describe('Match configuration', function () {
    serverIntegration(function (contextRef) {
        describe('a field the server cannot use', function () {
            const createLobbyRefusals: { field: string; body: Record<string, unknown>; message: string }[] = [
                { field: 'an unknown format', body: { format: 'sealed' }, message: 'Invalid game format \'sealed\'' },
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

            const enterQueueRefusals: { field: string; body: Record<string, unknown>; message: string }[] = [
                { field: 'an unknown format', body: { format: 'sealed' }, message: 'Invalid game format \'sealed\'' },
                { field: 'an unknown card pool', body: { cardPool: 'everything' }, message: 'Invalid card pool \'everything\'' },
            ];
            for (const refusal of enterQueueRefusals) {
                it(`is refused by enter-queue: ${refusal.field}`, async function () {
                    const { harness } = contextRef;
                    const client = harness.createClient();

                    const response = await client.requestAsync('post', '/api/enter-queue', {
                        ...premierBestOfOne,
                        deck: harness.decklists.validDecklist(),
                        ...refusal.body,
                    });

                    expect(response.status).toBe(400);
                    expect(response.body).toEqual({ success: false, message: refusal.message });
                });
            }
        });

        describe('each queue decided on', function () {
            for (const queue of expectedQueues.filter(hasNoDeckToPlay)) {
                it(`is let through by enter-queue, whose deck check then refuses every deck: ${describeCombination(queue)}`, async function () {
                    const { harness } = contextRef;
                    const client = harness.createClient();
                    const deck = harness.decklists.validDecklist({ format: queue.format, cardPool: CardPool.Current });

                    const response = await client.enterQueueAsync({ ...queue, deck });

                    expect(response.status).toBe(400);
                    expect(response.body).toEqual({ success: false, errors: jasmine.any(Object) });
                });
            }

            for (const queue of expectedQueues.filter((combination) => !hasNoDeckToPlay(combination))) {
                it(`matches two players: ${describeCombination(queue)}`, async function () {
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

        describe('any other queue', function () {
            for (const combination of combinationsNotIn(expectedQueues)) {
                it(`is refused by enter-queue: ${describeCombination(combination)}`, async function () {
                    const { harness } = contextRef;
                    const client = harness.createClient();

                    const response = await client.enterQueueAsync({ ...combination, deck: harness.decklists.validDecklist() });

                    expect(response.status).toBe(400);
                    expect(response.body).toEqual({ success: false, message: 'There is no matchmaking queue for that format, card pool and best-of mode' });
                });
            }
        });

        describe('each lobby decided on', function () {
            for (const lobby of expectedLobbies.filter(hasNoDeckToPlay)) {
                it(`is let through by create-lobby, whose deck check then refuses every deck: ${describeCombination(lobby)}`, async function () {
                    const { harness } = contextRef;
                    const client = harness.createClient();

                    const response = await client.createLobbyAsync({
                        ...lobby,
                        deck: harness.decklists.validDecklist({ format: lobby.format, cardPool: CardPool.Current }),
                        lobbyName: harness.uniqueLobbyName(),
                        isPrivate: true,
                    });

                    expect(response.status).toBe(400);
                    expect(response.body).toEqual({ success: false, errors: jasmine.any(Object) });
                });
            }

            for (const lobby of expectedLobbies.filter((configuration) => configuration.format !== SwuGameFormat.FauxSuns && !hasNoDeckToPlay(configuration))) {
                it(`can be created: ${describeCombination(lobby)}`, async function () {
                    const { harness } = contextRef;

                    const owner = await harness.openLobbyAsync({}, { isPrivate: true, config: lobby, deck: harness.decklists.validDecklist(lobby) });

                    expect(owner.lobbyState.gameFormat).toBe(lobby.format);
                    expect(owner.lobbyState.cardPool).toBe(lobby.cardPool);
                    expect(owner.lobbyState.winHistory.gamesToWinMode).toBe(lobby.gamesToWinMode);
                });
            }
        });

        describe('any other lobby', function () {
            for (const combination of combinationsNotIn(expectedLobbies)) {
                it(`is refused by create-lobby: ${describeCombination(combination)}`, async function () {
                    const { harness } = contextRef;
                    const client = harness.createClient();

                    const response = await client.createLobbyAsync({
                        ...combination,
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

import { DecklistSection } from '../../../../server/utils/deck/DeckInterfaces';
import { moveOnAsync, startPrivateSetAsync } from '../../../helpers/server/BestOfThreeSteps';
import { serverIntegration } from '../../../helpers/server/ServerIntegrationHelper';
import type { TestClient } from '../../../helpers/server/TestClient';

/** How many copies of the card with `cardId` are in one list of `client`'s deck, as their lobby state shows it. */
function copiesIn(client: TestClient, list: 'deck' | 'sideboard', cardId: string): number {
    return client.ownLobbyEntry.deck[list]?.find((entry: { id: string }) => entry.id === cardId)?.count ?? 0;
}

/**
 * Sideboarding between the games of a best-of-three set (part of the best-of-three area's row S4): from the set's second
 * game a player moves cards between their deck and their sideboard, and keeps the deck they played the first game with.
 * That sideboarding is refused in a set's first game is `protocol/CommandRejections`'.
 */
describe('Sideboarding in a best-of-three set', function () {
    serverIntegration(function (contextRef) {
        it('lets a player move a card from their deck to their sideboard and back from the set\'s second game', async function () {
            const { harness } = contextRef;
            const lobby = await startPrivateSetAsync(harness);
            const { owner, guest } = lobby;
            await guest.concedeAsync();
            await moveOnAsync(lobby);
            const [card] = owner.ownLobbyEntry.deck.deck;
            const copies = () => [copiesIn(owner, 'deck', card.id), copiesIn(owner, 'sideboard', card.id)];
            const [inDeck, inSideboard] = copies();

            await owner.updateDeckAsync(DecklistSection.Deck, card.id);

            expect(copies()).withContext('moved to the sideboard')
                .toEqual([inDeck - 1, inSideboard + 1]);

            await owner.updateDeckAsync(DecklistSection.Sideboard, card.id);

            expect(copies()).withContext('moved back')
                .toEqual([inDeck, inSideboard]);
            expect(owner.rejections).toEqual([]);
        });

        it('refuses another deck from the set\'s second game, keeping the deck the player played the first game with', async function () {
            const { harness } = contextRef;
            const lobby = await startPrivateSetAsync(harness);
            const { owner, guest } = lobby;
            await guest.concedeAsync();
            await moveOnAsync(lobby);
            const deckBefore = guest.ownLobbyEntry.deck;

            const response = await guest.changeDeckAsync(lobby.lobbyId, harness.decklists.validDecklist({ name: 'Another deck' }));

            expect(response.status).toBe(400);
            expect(response.body).toEqual({ success: false, error: 'Changing decks is not allowed after game 1 in a Bo3 set' });

            // a refused deck sends no lobby state, so the other player's ready status sends everyone the lobby state again
            await owner.setReadyStatusAsync(true);

            expect(guest.ownLobbyEntry.deck).toEqual(deckBefore);
        });
    });
});

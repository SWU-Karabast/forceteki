import { GamesToWinMode, RematchMode } from '../../../../server/game/core/Constants';
import { PromptType } from '../../../../server/game/core/gameSteps/PromptInterfaces';
import { MatchmakingType } from '../../../../server/gamenode/Lobby';
import { DecklistSection } from '../../../../server/utils/deck/DeckInterfaces';
import { moveOnAsync, startNextGameAsync, startPrivateSetAsync } from '../../../helpers/server/BestOfThreeSteps';
import { premierBestOfThree } from '../../../helpers/server/MatchConfigs';
import { serverIntegration } from '../../../helpers/server/ServerIntegrationHelper';
import type { ServerTestHarness } from '../../../helpers/server/ServerTestHarness';
import { initiativeChooserOf } from '../../../helpers/server/ServerTestHarness';
import type { TestClient } from '../../../helpers/server/TestClient';

const loserChooses = 'You lost the previous game. Choose the player to start with initiative:';
const flipWinnerChooses = 'You won the flip. Choose the player to start with initiative:';

/** How many copies of the card with `cardId` are in one list of `client`'s deck, as their lobby state shows it. */
function copiesIn(client: TestClient, list: 'deck' | 'sideboard', cardId: string): number {
    return client.ownLobbyEntry.deck[list]?.find((entry: { id: string }) => entry.id === cardId)?.count ?? 0;
}

/**
 * A quick match whose first game `first` has conceded, after which `first` asked for a rematch and `second` accepted it.
 * The two players are the lobby's `owner`, who starts its next game, and its `guest`.
 */
async function quickRematchAsync(harness: ServerTestHarness): Promise<{ first: TestClient; second: TestClient; owner: TestClient; guest: TestClient }> {
    const { first, second } = await harness.startQuickGameAsync();
    await first.concedeAsync();
    await first.requestRematchAsync(RematchMode.Regular);
    await second.rematchAsync();
    const owner = first.lobbyState.lobbyOwnerId === first.id ? first : second;
    return { first, second, owner, guest: owner === first ? second : first };
}

/** Both players of a lobby between games mark themselves ready and its owner starts the next game. */
async function startRematchGameAsync(owner: TestClient, guest: TestClient): Promise<void> {
    await owner.setReadyStatusAsync(true);
    await guest.setReadyStatusAsync(true);
    await owner.startGameAsync();
}

/**
 * Rematches (the best-of-three area's rows R1, R2 and R4 to R6): a player asks for one once a game has ended and the
 * other accepts it, in each of its modes, and what the lobby is then, including who chooses the initiative in its next
 * game. The rematch commands' refusals are `protocol/CommandRejections`', and a lobby between games refusing a newcomer
 * is `lobby/GameServerLobbyApi`'s and `lobby/SocketConnectionRouting`'s.
 */
describe('Rematches', function () {
    serverIntegration(function (contextRef) {
        describe('after best of one', function () {
            it('asks for a rematch, and on its acceptance returns both players to the lobby, unready, with the last winner kept', async function () {
                const { harness } = contextRef;
                const { owner, guest } = await harness.startLiveGameAsync();
                await guest.concedeAsync();

                await guest.requestRematchAsync(RematchMode.Regular);

                for (const client of [owner, guest]) {
                    expect(client.gameChatLines).withContext(client.id)
                        .toContain(`${guest.username} has requested a rematch!`);
                    expect(client.lobbyState.rematchRequest).withContext(client.id)
                        .toEqual({ initiator: guest.id, mode: RematchMode.Regular });
                }

                await owner.rematchAsync();

                for (const client of [owner, guest]) {
                    const lobbyState = client.lobbyState;
                    expect(lobbyState.gameOngoing).withContext(client.id)
                        .toBeFalse();
                    expect(lobbyState.rematchRequest).withContext(client.id)
                        .toBeNull();
                    expect(lobbyState.users.map((user: { ready: boolean }) => user.ready)).withContext(client.id)
                        .toEqual([false, false]);
                    expect(lobbyState.winHistory).withContext(client.id)
                        .toEqual({ gamesToWinMode: GamesToWinMode.BestOfOne, lastWinnerId: owner.id });
                }
                // TODO (open finding #25): add that the loser of the lobby's first game chooses the initiative in its rematch
                // when no deck has changed since that game, once a deck chosen before the game no longer counts as a change.
            });

            it('makes a quick match\'s lobby a public one', async function () {
                const { harness } = contextRef;
                const { first, second } = await harness.startQuickGameAsync();
                expect(first.lobbyState.gameType).withContext('a quick match')
                    .toBe(MatchmakingType.Quick);
                await first.concedeAsync();
                await first.requestRematchAsync(RematchMode.Regular);

                await second.rematchAsync();

                for (const client of [first, second]) {
                    expect(client.lobbyState.gameType).withContext(client.id)
                        .toBe(MatchmakingType.PublicLobby);
                }
            });

            it('gives the initiative choice in the rematch to the loser of the last game when no deck has changed since it', async function () {
                const { harness } = contextRef;
                const { first, owner, guest } = await quickRematchAsync(harness);

                await startRematchGameAsync(owner, guest);

                expect(first.prompt).toEqual(jasmine.objectContaining({ promptType: PromptType.Initiative, menuTitle: loserChooses }));
            });

            it('flips a coin for the initiative choice in the rematch when a player has changed their deck since the last game', async function () {
                const { harness } = contextRef;
                const { second, owner, guest } = await quickRematchAsync(harness);
                expect((await second.changeDeckAsync(second.lobbyId, harness.decklists.validDecklist({ name: 'Another deck' }))).status).toBe(200);

                await startRematchGameAsync(owner, guest);

                const { chooser } = initiativeChooserOf(owner, guest);
                expect(chooser.prompt.menuTitle).toBe(flipWinnerChooses);
                // TODO (open finding #28): add that after a drawn best-of-one game the rematch's initiative choice goes to the
                // winner of a coin flip (the owner's decision 3), once a draw no longer hands it to the first player listed.
            });

            it('converts to best of three, counting the game played as the set\'s first, with sideboarding open and decks fixed', async function () {
                const { harness } = contextRef;
                const { owner, guest, lobbyId } = await harness.startLiveGameAsync({}, {}, { isPrivate: true });
                await guest.concedeAsync();
                await guest.requestRematchAsync(RematchMode.Bo1ConvertToBo3);

                await owner.rematchAsync();

                for (const client of [owner, guest]) {
                    const set = client.setHistory;
                    expect(set.currentGameNumber).withContext(client.id)
                        .toBe(2);
                    expect(set.winsPerPlayer[owner.id]).withContext(`${client.id}: the winner of the game converted`)
                        .toBe(1);
                    expect(set.setEndResult).withContext(client.id)
                        .toBeUndefined();
                }
                // TODO (open finding #29): add that both players are in the converted set's score, the loser at 0 wins, and in
                // its player names, once a set converted from best of one records its players.

                // the deck is the minimum size, so a card sideboarded out goes back in for the next game to start
                const [card] = owner.ownLobbyEntry.deck.deck;
                const inSideboard = copiesIn(owner, 'sideboard', card.id);
                await owner.updateDeckAsync(DecklistSection.Deck, card.id);
                expect(copiesIn(owner, 'sideboard', card.id)).withContext('sideboarding is open')
                    .toBe(inSideboard + 1);
                await owner.updateDeckAsync(DecklistSection.Sideboard, card.id);
                expect((await guest.changeDeckAsync(lobbyId, harness.decklists.validDecklist({ name: 'Another deck' }))).status)
                    .withContext('the decks are fixed')
                    .toBe(400);

                await owner.setReadyStatusAsync(true);
                await guest.setReadyStatusAsync(true);

                expect(guest.prompt).withContext('the loser of the game converted chooses')
                    .toEqual(jasmine.objectContaining({ promptType: PromptType.Initiative, menuTitle: loserChooses }));
            });
        });

        describe('after best of three', function () {
            it('starts a new set: game 1 with the score cleared, the sideboards restored, and the initiative to the winner of a coin flip', async function () {
                const { harness } = contextRef;
                const lobby = await harness.startLiveGameAsync({}, {}, {
                    isPrivate: true,
                    config: premierBestOfThree,
                    guestDeck: harness.decklists.validDecklistWithSideboard(),
                });
                const { owner, guest } = lobby;
                await guest.concedeAsync();
                await moveOnAsync(lobby);
                // the guest swaps a card of their deck for the one in their sideboard
                const [out] = guest.ownLobbyEntry.deck.deck;
                const [spare] = guest.ownLobbyEntry.deck.sideboard;
                const copies = () => [out.id, spare.id].map((id) => [copiesIn(guest, 'deck', id), copiesIn(guest, 'sideboard', id)]);
                const asBuilt = copies();
                await guest.updateDeckAsync(DecklistSection.Deck, out.id);
                await guest.updateDeckAsync(DecklistSection.Sideboard, spare.id);
                expect(copies()).withContext('swapped').not.toEqual(asBuilt);
                await startNextGameAsync(lobby);
                await guest.concedeAsync();
                await guest.requestRematchAsync(RematchMode.NewBo3);

                await owner.rematchAsync();

                for (const client of [owner, guest]) {
                    expect(client.setHistory).withContext(client.id)
                        .toEqual({ gamesToWinMode: GamesToWinMode.BestOfThree, currentGameNumber: 1, winsPerPlayer: {} });
                }
                expect(copies()).withContext('the deck and sideboard the guest started the set with')
                    .toEqual(asBuilt);

                await startRematchGameAsync(owner, guest);

                const { chooser } = initiativeChooserOf(owner, guest);
                expect(chooser.prompt.menuTitle).toBe(flipWinnerChooses);
            });

            it('asks for a new set in the lobby chat when the set ended between games, and on its acceptance starts it', async function () {
                const { harness } = contextRef;
                const lobby = await startPrivateSetAsync(harness);
                const { owner, guest } = lobby;
                await guest.concedeAsync();
                await moveOnAsync(lobby);
                await guest.concedeBo3Async();

                await guest.requestRematchAsync(RematchMode.NewBo3);

                for (const client of [owner, guest]) {
                    expect(client.lobbyChatLines).withContext(client.id)
                        .toContain(`${guest.username} has requested a new best-of-three match!`);
                    expect(client.lobbyState.rematchRequest).withContext(client.id)
                        .toEqual({ initiator: guest.id, mode: RematchMode.NewBo3 });
                }

                await owner.rematchAsync();

                for (const client of [owner, guest]) {
                    expect(client.setHistory).withContext(client.id)
                        .toEqual({ gamesToWinMode: GamesToWinMode.BestOfThree, currentGameNumber: 1, winsPerPlayer: {} });
                }
            });
        });
    });
});

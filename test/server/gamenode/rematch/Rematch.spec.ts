import { GamesToWinMode, RematchMode } from '../../../../server/game/core/Constants';
import { PromptType } from '../../../../server/game/core/gameSteps/PromptInterfaces';
import { MatchmakingType } from '../../../../server/gamenode/Lobby';
import { CommandRejectionReason, LobbyCommand } from '../../../../server/gamenode/SocketCommands';
import { DecklistSection } from '../../../../server/utils/deck/DeckInterfaces';
import { drawGameAsync, moveOnAsync, setHistoryOf, startNextGameAsync, startPrivateSetAsync } from '../../../helpers/server/BestOfThreeSteps';
import { premierBestOfThree } from '../../../helpers/server/MatchConfigs';
import { serverIntegration } from '../../../helpers/server/ServerIntegrationHelper';
import type { ServerTestHarness } from '../../../helpers/server/ServerTestHarness';
import { initiativeChooserOf } from '../../../helpers/server/ServerTestHarness';
import type { TestClient } from '../../../helpers/server/TestClient';

const loserChooses = 'You lost the previous game. Choose the player to start with initiative:';
const flipWinnerChooses = 'You won the flip. Choose the player to start with initiative:';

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

/**
 * Both players of a lobby between games mark themselves ready and its owner starts the next game.
 *
 * Throws, rather than failing an expectation, if no game starts.
 */
async function startRematchGameAsync(owner: TestClient, guest: TestClient): Promise<void> {
    await owner.setReadyStatusAsync(true);
    await guest.setReadyStatusAsync(true);
    await owner.startGameAsync();
    if (!owner.lobbyState?.gameOngoing) {
        throw new Error(`startRematchGameAsync: no game started in lobby ${owner.lobbyId}`);
    }
}

/**
 * Rematches (the best-of-three area's rows R1, R2 and R4 to R6): a player asks for one once a game has ended and the
 * other accepts it, in each of its modes but the quick one, and what the lobby is then, including who chooses the
 * initiative in its next game. A quick rematch (row R3), accepted by the other player starting the game, is
 * `protocol/SocketCommands`'. The rematch commands' refusals are `protocol/CommandRejections`', and a lobby between games
 * refusing a newcomer is `lobby/GameServerLobbyApi`'s and `lobby/SocketConnectionRouting`'s.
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
                    expect(client.readyStatuses).withContext(client.id)
                        .toEqual([false, false]);
                    expect(lobbyState.winHistory).withContext(client.id)
                        .toEqual({ gamesToWinMode: GamesToWinMode.BestOfOne, lastWinnerId: owner.id });
                }
            });

            for (const leaving of ['asked for it', 'was asked']) {
                it(`withdraws a rematch asked for when the player who ${leaving} leaves, so there is none to accept`, async function () {
                    const { owner, guest } = await contextRef.harness.startLiveGameAsync();
                    await guest.concedeAsync();
                    const [leaver, stayer] = [guest, owner];
                    const asker = leaving === 'asked for it' ? leaver : stayer;
                    await asker.requestRematchAsync(RematchMode.Regular);
                    expect(stayer.lobbyState.rematchRequest).withContext('asked for')
                        .toEqual({ initiator: asker.id, mode: RematchMode.Regular });

                    await leaver.manualDisconnectAsync();

                    expect(stayer.lobbyState.rematchRequest).toBeNull();

                    await stayer.rematchAsync();

                    expect(stayer.rejections).toEqual([{ command: LobbyCommand.Rematch, reason: CommandRejectionReason.NotAllowed }]);
                });
            }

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

            it('gives the initiative choice in a lobby\'s first rematch to the loser, a deck chosen before the first game not counting as a change', async function () {
                const { harness } = contextRef;
                // the guest chooses their deck in the lobby, as a guest does
                const { owner, guest } = await harness.startLiveGameAsync();
                await guest.concedeAsync();
                await guest.requestRematchAsync(RematchMode.Regular);
                await owner.rematchAsync();

                await startRematchGameAsync(owner, guest);

                expect(guest.prompt).toEqual(jasmine.objectContaining({ promptType: PromptType.Initiative, menuTitle: loserChooses }));
            });

            it('flips a coin for the initiative choice in the rematch when a player has changed their deck since the last game', async function () {
                const { harness } = contextRef;
                const { second, owner, guest } = await quickRematchAsync(harness);
                expect((await second.changeDeckAsync(second.lobbyId, harness.decklists.validDecklist({ name: 'Another deck' }))).status).toBe(200);

                await startRematchGameAsync(owner, guest);

                const { chooser } = initiativeChooserOf(owner, guest);
                expect(chooser.prompt.menuTitle).toBe(flipWinnerChooses);
            });

            it('converts to best of three, counting the game played as the set\'s first, with sideboarding open and decks fixed', async function () {
                const { harness } = contextRef;
                const lobby = await harness.startLiveGameAsync({}, {}, { isPrivate: true });
                const { owner, guest, lobbyId } = lobby;
                await guest.concedeAsync();
                await guest.requestRematchAsync(RematchMode.Bo1ConvertToBo3);

                await owner.rematchAsync();

                for (const client of [owner, guest]) {
                    expect(client.setHistory).withContext(`${client.id}: both players in the score, the game converted won by the owner`)
                        .toEqual(setHistoryOf(lobby, 2, [1, 0]));
                }

                // the deck is the minimum size, so a card sideboarded out goes back in for the next game to start
                const [card] = owner.ownLobbyEntry.deck.deck;
                const inSideboard = owner.copiesInDeck(DecklistSection.Sideboard, card.id);
                await owner.updateDeckAsync(DecklistSection.Deck, card.id);
                expect(owner.copiesInDeck(DecklistSection.Sideboard, card.id)).withContext('sideboarding is open')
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

            // two anonymous players are refused the conversion outside a private lobby: `protocol/CommandRejections`
            for (const asking of ['signed-in', 'anonymous'] as const) {
                it(`converts a public lobby's game to best of three when one player is signed in, asked for by the ${asking} one`, async function () {
                    const { harness } = contextRef;
                    const { owner, guest } = await harness.startLiveGameAsync({ authenticated: true }, {});
                    await guest.concedeAsync();
                    const [asker, accepter] = asking === 'signed-in' ? [owner, guest] : [guest, owner];

                    await asker.requestRematchAsync(RematchMode.Bo1ConvertToBo3);
                    await accepter.rematchAsync();

                    expect(asker.rejections).toEqual([]);
                    for (const client of [owner, guest]) {
                        expect(client.lobbyState.gameType).withContext(client.id)
                            .toBe(MatchmakingType.PublicLobby);
                        expect(client.setHistory.currentGameNumber).withContext(client.id)
                            .toBe(2);
                    }
                });
            }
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
                const copies = () => [out.id, spare.id].map((id) => [guest.copiesInDeck(DecklistSection.Deck, id), guest.copiesInDeck(DecklistSection.Sideboard, id)]);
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

            it('asks for a new set in the lobby chat when the set ended between games, and on its acceptance starts it, with neither player ready', async function () {
                const { harness } = contextRef;
                const lobby = await startPrivateSetAsync(harness);
                const { owner, guest } = lobby;
                await guest.concedeAsync();
                await moveOnAsync(lobby);
                // ready for the set's next game, which the concession means is never played
                await owner.setReadyStatusAsync(true);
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
                    expect(client.readyStatuses).withContext(client.id)
                        .toEqual([false, false]);
                }
            });
        });
    });

    describe('on a server that allows anonymous players a best-of-three set', function () {
        serverIntegration(function (contextRef) {
            it('converts a public lobby\'s game between two anonymous players to best of three', async function () {
                const { harness } = contextRef;
                const { owner, guest } = await harness.startLiveGameAsync();
                await guest.concedeAsync();

                await guest.requestRematchAsync(RematchMode.Bo1ConvertToBo3);
                await owner.rematchAsync();

                expect(guest.rejections).toEqual([]);
                expect(owner.setHistory.currentGameNumber).toBe(2);
            });
        }, { config: { allowAnonymousBestOfThree: true } });
    });

    // a game is drawn by both players running out of time at once, which needs a timed game
    describe('on a server with action timers', function () {
        serverIntegration(function (contextRef) {
            it('flips a coin for the initiative choice in the rematch after a drawn best-of-one game', async function () {
                const { harness } = contextRef;
                const lobby = await harness.startLiveGameAsync();
                const { owner, guest } = lobby;
                await drawGameAsync(harness, lobby);
                await guest.requestRematchAsync(RematchMode.Regular);
                await owner.rematchAsync();

                await startRematchGameAsync(owner, guest);

                const { chooser } = initiativeChooserOf(owner, guest);
                expect(chooser.prompt.menuTitle).toBe(flipWinnerChooses);
            });
        }, { config: { actionTimersEnabled: true } });
    });
});

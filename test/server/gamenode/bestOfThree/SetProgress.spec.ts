import { PromptType } from '../../../../server/game/core/gameSteps/PromptInterfaces';
import { Bo3SetEndedReason } from '../../../../server/gamenode/Lobby';
import {
    drawGameAsync,
    moveOnAsync,
    setHistoryOf,
    startNextGameAsync,
    startPrivateSetAsync,
    startPublicSetAsync
} from '../../../helpers/server/BestOfThreeSteps';
import { premierBestOfThree } from '../../../helpers/server/MatchConfigs';
import { serverIntegration } from '../../../helpers/server/ServerIntegrationHelper';
import { initiativeChooserOf } from '../../../helpers/server/ServerTestHarness';

const wonTwoGames = { endedReason: Bo3SetEndedReason.WonTwoGames as const };

/**
 * A best-of-three set from game to game (the best-of-three area's rows S1 to S5 and S7): its first game, the score both
 * players are sent after each game, the move on to the next game, who chooses the initiative in it, and the set decided
 * by two wins, drawn games counting for nobody. Conceding, leaving and running out of time are `SetForfeits`', the timers
 * between a timed set's games `SetTimers`', and sideboarding `Sideboarding`'s.
 */
describe('Best-of-three set progress', function () {
    serverIntegration(function (contextRef) {
        it('starts a set\'s first game only when the owner starts it once both players are ready, with the initiative to the winner of a coin flip', async function () {
            const { harness } = contextRef;
            const lobby = await harness.createLobbyWithGuestAsync({}, {}, { isPrivate: true, config: premierBestOfThree });
            const { owner, guest } = lobby;
            expect((await guest.changeDeckAsync(lobby.lobbyId, harness.decklists.validDecklist())).status).toBe(200);

            await owner.setReadyStatusAsync(true);
            await guest.setReadyStatusAsync(true);

            expect(owner.lobbyState.gameOngoing).withContext('both players ready, the set waits for the owner')
                .toBeFalse();

            await owner.startGameAsync();

            for (const client of [owner, guest]) {
                expect(client.setHistory).withContext(client.id)
                    .toEqual(setHistoryOf(lobby, 1, [0, 0]));
            }
            const { chooser } = initiativeChooserOf(owner, guest);
            expect(chooser.prompt.menuTitle).toBe('You won the flip. Choose the player to start with initiative:');
        });

        it('counts each game that does not decide the set towards its winner\'s score, shown to both players with no result', async function () {
            const { harness } = contextRef;
            const lobby = await startPrivateSetAsync(harness);
            const { owner, guest } = lobby;

            await guest.concedeAsync();

            for (const client of [owner, guest]) {
                expect(client.setHistory).withContext(`${client.id}, after game 1`)
                    .toEqual(setHistoryOf(lobby, 1, [1, 0]));
            }

            await moveOnAsync(lobby);
            await startNextGameAsync(lobby);
            await owner.concedeAsync();

            for (const client of [owner, guest]) {
                expect(client.setHistory).withContext(`${client.id}, after game 2`)
                    .toEqual(setHistoryOf(lobby, 2, [1, 1]));
            }
        });

        it('goes on to the next game once both players confirm, announcing each confirmation, and returns both to the lobby unready', async function () {
            const { harness } = contextRef;
            const lobby = await startPrivateSetAsync(harness);
            const { owner, guest } = lobby;
            await guest.concedeAsync();

            await owner.proceedToNextBo3GameAsync();

            // TODO (open finding #30): add that the other player is sent the game chat's line saying this player is ready to
            // go on, which the end-of-game screen shows, once the confirmation sends the game state.
            expect(guest.lobbyChatLines).toContain(`${owner.username} is ready for the next game.`);
            expect(owner.lobbyState.hasConfirmedNextGame).withContext('the player who confirmed')
                .toBeTrue();
            expect(guest.lobbyState.hasConfirmedNextGame).withContext('the player who has not')
                .toBeFalse();
            expect(guest.lobbyState.gameOngoing).withContext('still at the end of game 1')
                .toBeTrue();

            await guest.proceedToNextBo3GameAsync();

            for (const client of [owner, guest]) {
                expect(client.lobbyChatLines).withContext(client.id)
                    .toContain('Both players confirmed. Proceeding to game 2.');
                expect(client.setHistory.currentGameNumber).withContext(client.id)
                    .toBe(2);
                expect(client.lobbyState.gameOngoing).withContext(client.id)
                    .toBeFalse();
                expect(client.lobbyState.users.map((user: { ready: boolean }) => user.ready)).withContext(client.id)
                    .toEqual([false, false]);
                expect(client.lobbyState.hasConfirmedNextGame).withContext(client.id)
                    .toBeFalse();
            }
        });

        it('starts the next game by itself once both players are ready, with the initiative chosen by the loser of the previous game', async function () {
            const { harness } = contextRef;
            const lobby = await startPrivateSetAsync(harness);
            const { owner, guest } = lobby;
            await guest.concedeAsync();
            await moveOnAsync(lobby);

            await owner.setReadyStatusAsync(true);

            expect(guest.lobbyState.gameOngoing).withContext('one player ready')
                .toBeFalse();

            await guest.setReadyStatusAsync(true);

            for (const client of [owner, guest]) {
                expect(client.lobbyState.gameOngoing).withContext(client.id)
                    .toBeTrue();
                expect(client.gameState.winners).withContext(client.id)
                    .toEqual([]);
            }
            expect(guest.prompt).toEqual(jasmine.objectContaining({
                promptType: PromptType.Initiative,
                menuTitle: 'You lost the previous game. Choose the player to start with initiative:',
            }));
            expect(owner.prompt.promptType).not.toBe(PromptType.Initiative);
            // TODO (open finding #28): add that after a drawn game of a set, the player who chose the initiative for the drawn
            // game chooses it again (the official rule), once the lobby keeps who chose it.
        });

        it('decides the set when a player wins a second game, and sends both players the win', async function () {
            const { harness } = contextRef;
            const lobby = await startPrivateSetAsync(harness);
            const { owner, guest } = lobby;
            await guest.concedeAsync();
            await moveOnAsync(lobby);
            await startNextGameAsync(lobby);

            await guest.concedeAsync();

            for (const client of [owner, guest]) {
                expect(client.setHistory).withContext(client.id)
                    .toEqual(setHistoryOf(lobby, 2, [2, 0], wonTwoGames));
            }
            // TODO (open finding #27): add that a player who leaves a private set won two games to none is not announced as
            // conceding it, once the deciding game stores the set's result in an untimed set too.
        });
    });

    describe('in a timed set', function () {
        serverIntegration(function (contextRef) {
            it('decides the set when a player wins a second game, and sends both players the win', async function () {
                const { harness } = contextRef;
                const lobby = await startPublicSetAsync(harness);
                const { owner, guest } = lobby;
                await guest.concedeAsync();
                await moveOnAsync(lobby);
                await startNextGameAsync(lobby);

                await guest.concedeAsync();

                for (const client of [owner, guest]) {
                    expect(client.setHistory).withContext(client.id)
                        .toEqual(setHistoryOf(lobby, 2, [2, 0], wonTwoGames));
                }
            });

            it('goes on past a third game until a player has won two, a drawn game counting for nobody', async function () {
                const { harness } = contextRef;
                const lobby = await startPublicSetAsync(harness);
                const { owner, guest } = lobby;

                await drawGameAsync(harness, lobby);

                expect(owner.setHistory).withContext('after a drawn game 1')
                    .toEqual(setHistoryOf(lobby, 1, [0, 0]));

                await moveOnAsync(lobby);
                await startNextGameAsync(lobby);
                await guest.concedeAsync();
                await moveOnAsync(lobby);
                await startNextGameAsync(lobby);
                await owner.concedeAsync();

                expect(owner.setHistory).withContext('one game each after three')
                    .toEqual(setHistoryOf(lobby, 3, [1, 1]));

                await moveOnAsync(lobby);
                await startNextGameAsync(lobby);
                await guest.concedeAsync();

                for (const client of [owner, guest]) {
                    expect(client.setHistory).withContext(client.id)
                        .toEqual(setHistoryOf(lobby, 4, [2, 1], wonTwoGames));
                }
            });
        }, { config: { actionTimersEnabled: true } });
    });
});

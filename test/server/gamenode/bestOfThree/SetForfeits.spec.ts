import { Bo3SetEndedReason } from '../../../../server/gamenode/Lobby';
import { actionTimerLimits } from '../../../helpers/server/ActionTimerLimits';
import { moveOnAsync, setHistoryOf, startPrivateSetAsync, startPublicSetAsync } from '../../../helpers/server/BestOfThreeSteps';
import { premierBestOfThree } from '../../../helpers/server/MatchConfigs';
import { serverIntegration } from '../../../helpers/server/ServerIntegrationHelper';
import type { TestClient } from '../../../helpers/server/TestClient';

const disconnectGraceMs = 20_000;

/** The set's result when `player` has conceded it, or forfeited it by leaving or running out of time. */
function concededBy(player: TestClient) {
    return { endedReason: Bo3SetEndedReason.Concede as const, concedingPlayerId: player.id };
}

/**
 * A best-of-three set ended before a player has won two games (the best-of-three area's rows S8, S10 and S14): conceding
 * it, during a game or between games; leaving it, which concedes it once its first game has started; and running out of
 * time in one of its games. Each ends the set with a concession by that player, which both players are sent.
 */
describe('Forfeiting a best-of-three set', function () {
    serverIntegration(function (contextRef) {
        describe('by conceding it', function () {
            it('during a game: the game is conceded, and both players are told the set is', async function () {
                const { harness } = contextRef;
                const lobby = await startPrivateSetAsync(harness);
                const { owner, guest } = lobby;

                await guest.concedeBo3Async();

                for (const client of [owner, guest]) {
                    expect(client.gameState.winners).withContext(client.id)
                        .toEqual([owner.username]);
                    expect(client.gameChatLines).withContext(client.id)
                        .toEqual(jasmine.arrayContaining([
                            `${guest.username} concedes the game`,
                            `${guest.username} concedes the best-of-three set`,
                        ]));
                    expect(client.setHistory).withContext(client.id)
                        .toEqual(setHistoryOf(lobby, 1, [1, 0], concededBy(guest)));
                }
            });

            it('between games: the lobby chat says so, and both players are sent the concession', async function () {
                const { harness } = contextRef;
                const lobby = await startPrivateSetAsync(harness);
                const { owner, guest } = lobby;
                await guest.concedeAsync();
                await moveOnAsync(lobby);

                await guest.concedeBo3Async();

                for (const client of [owner, guest]) {
                    expect(client.lobbyChatLines).withContext(client.id)
                        .toContain(`${guest.username} has conceded the set.`);
                    expect(client.setHistory).withContext(client.id)
                        .toEqual(setHistoryOf(lobby, 2, [1, 0], concededBy(guest)));
                }
            });
        });

        describe('by leaving it', function () {
            it('does not happen before the set\'s first game: a player may leave then without conceding', async function () {
                const { harness } = contextRef;
                const { owner, guest } = await harness.createLobbyWithGuestAsync({}, {}, { isPrivate: true, config: premierBestOfThree });

                await guest.manualDisconnectAsync();

                expect(owner.lobbyChatLines).toContain(`${guest.username} has left the lobby`);
                expect(owner.setHistory.setEndResult).toBeUndefined();
            });

            it('during a game concedes the set for the player who leaves, and the other player wins the game', async function () {
                const { harness } = contextRef;
                const lobby = await startPrivateSetAsync(harness);
                const { owner, guest } = lobby;

                await guest.manualDisconnectAsync();

                expect(owner.gameState.winners).toEqual([owner.username]);
                expect(owner.gameChatLines).toEqual(jasmine.arrayContaining([
                    `${guest.username} concedes the best-of-three set`,
                    `${guest.username} has left the game`,
                ]));
                expect(owner.setHistory).toEqual(setHistoryOf(lobby, 1, [1, 0], concededBy(guest)));
            });

            it('between games concedes the set for the player who leaves', async function () {
                const { harness } = contextRef;
                const lobby = await startPrivateSetAsync(harness);
                const { owner, guest } = lobby;
                await guest.concedeAsync();
                await moveOnAsync(lobby);

                await guest.manualDisconnectAsync();

                expect(owner.lobbyChatLines).toEqual(jasmine.arrayContaining([
                    `${guest.username} has left the lobby`,
                    `${guest.username} has conceded the set.`,
                ]));
                expect(owner.setHistory).toEqual(setHistoryOf(lobby, 2, [1, 0], concededBy(guest)));
            });

            it('takes a dropped connection that is not back within the 20-second grace window as leaving, which concedes the set', async function () {
                const { harness } = contextRef;
                const lobby = await startPrivateSetAsync(harness);
                const { owner, guest } = lobby;

                await guest.disconnectTransportAsync();

                await harness.clock.advanceToDeadlineAsync(disconnectGraceMs, {
                    justBefore: () => {
                        expect(owner.gameState.winners).toEqual([]);
                    },
                    atDeadline: () => {
                        expect(owner.gameState.winners).toEqual([owner.username]);
                        expect(owner.setHistory).toEqual(setHistoryOf(lobby, 1, [1, 0], concededBy(guest)));
                    },
                });
            });
        });
    });

    describe('by running out of time', function () {
        serverIntegration(function (contextRef) {
            it('concedes the set for the player who runs out of time in one of its games, who loses the game by timeout', async function () {
                const { harness } = contextRef;
                const lobby = await startPublicSetAsync(harness);
                const { active, waiting } = await harness.playThroughSetupAsync(lobby.owner, lobby.guest);

                await harness.clock.advanceAsync(actionTimerLimits.turnTimeMs + actionTimerLimits.mainTimeMs);

                for (const client of [active, waiting]) {
                    expect(client.gameState.winners).withContext(client.id)
                        .toEqual([waiting.username]);
                    expect(client.gameChatLines).withContext(client.id)
                        .toEqual(jasmine.arrayContaining([
                            `Game ended due to ${active.username} timing out.`,
                            `${active.username} concedes the best-of-three set`,
                        ]));
                    expect(client.setHistory.setEndResult).withContext(client.id)
                        .toEqual(concededBy(active));
                }
            });
        }, { config: { actionTimersEnabled: true } });
    });
});

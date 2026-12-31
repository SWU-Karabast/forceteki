import { actionTimerLimits } from '../../../helpers/server/ActionTimerLimits';
import {
    concededBy,
    moveOnAsync,
    setConcededLine,
    setHistoryOf,
    startNextGameAsync,
    startPrivateSetAsync,
    startPublicSetAsync,
    wonTwoGames
} from '../../../helpers/server/BestOfThreeSteps';
import { premierBestOfThree } from '../../../helpers/server/MatchConfigs';
import { serverIntegration } from '../../../helpers/server/ServerIntegrationHelper';
import type { TestClient } from '../../../helpers/server/TestClient';

const disconnectGraceMs = 20_000;

/** The game chat from `line` on, which shows all that was said of the end of a game and not only that it was said. */
function gameChatFromLine(client: TestClient, line: string): string[] {
    const start = client.gameChatLines.indexOf(line);
    return start === -1 ? [] : client.gameChatLines.slice(start);
}

/**
 * A best-of-three set given up by a player (the best-of-three area's rows S8, S10 and S14): conceding it, during a game or
 * between games; leaving it, which concedes it once its first game has started; and running out of time in one of its
 * games. Each ends the set with a concession by that player, which both players are sent, unless the game being played gives
 * the opponent their second win: the set is then won on that.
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
                            setConcededLine(guest),
                        ]));
                    expect(client.setHistory).withContext(client.id)
                        .toEqual(setHistoryOf(lobby, 1, [1, 0], concededBy(guest)));
                }
            });

            it('during a game after winning one: the set ends as conceded, with a win each', async function () {
                const { harness } = contextRef;
                const lobby = await startPrivateSetAsync(harness);
                const { owner, guest } = lobby;
                await guest.concedeAsync();
                await moveOnAsync(lobby);
                await startNextGameAsync(lobby);

                await owner.concedeBo3Async();

                for (const client of [owner, guest]) {
                    expect(client.setHistory).withContext(client.id)
                        .toEqual(setHistoryOf(lobby, 2, [1, 1], concededBy(owner)));
                }
            });

            it('during a game that gives the opponent their second win: the set is won on that', async function () {
                const { harness } = contextRef;
                const lobby = await startPrivateSetAsync(harness);
                const { owner, guest } = lobby;
                await guest.concedeAsync();
                await moveOnAsync(lobby);
                await startNextGameAsync(lobby);

                await guest.concedeBo3Async();

                for (const client of [owner, guest]) {
                    expect(client.gameChatLines).withContext(client.id)
                        .toContain(setConcededLine(guest));
                    expect(client.setHistory).withContext(client.id)
                        .toEqual(setHistoryOf(lobby, 2, [2, 0], wonTwoGames));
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

            it('during a game concedes the set for the player who leaves, and the other player wins the game they left', async function () {
                const { harness } = contextRef;
                const lobby = await startPrivateSetAsync(harness);
                const { owner, guest } = lobby;

                await guest.manualDisconnectAsync();

                expect(owner.gameState.winners).toEqual([owner.username]);
                expect(gameChatFromLine(owner, setConcededLine(guest))).withContext('the game is not conceded')
                    .toEqual([
                        setConcededLine(guest),
                        `${guest.username} has left the game`,
                        `${owner.username} has won the game`,
                    ]);
                expect(owner.setHistory).toEqual(setHistoryOf(lobby, 1, [1, 0], concededBy(guest)));
            });

            it('during a game that gives the other player their second win ends the set as won', async function () {
                const { harness } = contextRef;
                const lobby = await startPrivateSetAsync(harness);
                const { owner, guest } = lobby;
                await guest.concedeAsync();
                await moveOnAsync(lobby);
                await startNextGameAsync(lobby);

                await guest.manualDisconnectAsync();

                expect(owner.setHistory).toEqual(setHistoryOf(lobby, 2, [2, 0], wonTwoGames));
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
                    expect(gameChatFromLine(client, `Game ended due to ${active.username} timing out.`)).withContext(`${client.id}: the game is not conceded`)
                        .toEqual([
                            `Game ended due to ${active.username} timing out.`,
                            setConcededLine(active),
                            `${waiting.username} has won the game`,
                        ]);
                    expect(client.setHistory.setEndResult).withContext(client.id)
                        .toEqual(concededBy(active));
                    expect(client.lobbyChatLines).withContext(`${client.id}: no move to a next game`)
                        .not.toContain(jasmine.stringContaining('moved to the next lobby'));
                }
            });

            it('ends the set as won when the game gives the opponent their second win', async function () {
                const { harness } = contextRef;
                const lobby = await startPublicSetAsync(harness);
                const { owner, guest } = lobby;
                await guest.concedeAsync();
                await moveOnAsync(lobby);
                await startNextGameAsync(lobby);
                // the guest, who lost game 1 and so chooses, takes the initiative, and is the one to act
                const { active } = await harness.playThroughSetupAsync(owner, guest, guest);
                expect(active).toBe(guest);

                await harness.clock.advanceAsync(actionTimerLimits.turnTimeMs + actionTimerLimits.mainTimeMs);

                for (const client of [owner, guest]) {
                    expect(client.setHistory).withContext(client.id)
                        .toEqual(setHistoryOf(lobby, 2, [2, 0], wonTwoGames));
                }
            });
        }, { config: { actionTimersEnabled: true } });
    });
});

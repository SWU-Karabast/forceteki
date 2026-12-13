import { PlayerTimeRemainingStatus } from '../../../../server/game/core/actionTimer/IActionTimer';
import { RematchMode } from '../../../../server/game/core/Constants';
import { Bo3SetEndedReason } from '../../../../server/gamenode/Lobby';
import { moveOnAsync, startNextGameAsync, startPrivateSetAsync, startPublicSetAsync } from '../../../helpers/server/BestOfThreeSteps';
import { serverIntegration } from '../../../helpers/server/ServerIntegrationHelper';
import type { ILobbyWithGuest, ServerTestHarness } from '../../../helpers/server/ServerTestHarness';
import type { TestClient } from '../../../helpers/server/TestClient';

const transitionAnnounced = 'The game will be ended and moved to the next lobby in 30 seconds.';
const warningAnnounced = '20 seconds remaining to sideboard and ready up.';
const dangerAnnounced = '10 seconds remaining to sideboard and ready up.';
const timerStopped = 'Timer stopped. It will be reset when a player is ready.';

/** The set's result when `player` has conceded it. */
function concededBy(player: TestClient) {
    return { endedReason: Bo3SetEndedReason.Concede as const, concedingPlayerId: player.id };
}

/** The ready timer's announcement as the first player readies, giving the other `seconds` to ready too. */
function readyTimerStarted(seconds: number): string {
    return `Timer started because a player has readied. Both players must be readied within ${seconds} seconds.`;
}

/** A timed set whose first game the guest has conceded, both players having then confirmed going on to game 2. */
async function timedSetAtSecondGameAsync(harness: ServerTestHarness): Promise<ILobbyWithGuest> {
    const lobby = await startPublicSetAsync(harness);
    await lobby.guest.concedeAsync();
    await moveOnAsync(lobby);
    return lobby;
}

/**
 * The timers between the games of a timed set, a public or quick lobby's while the server has action timers on (the
 * best-of-three area's rows S9 and S11 to S13). After a game that does not decide the set, the transition timer moves the
 * players on to the next game 30 seconds later, unless both have confirmed first. In the lobby between games, the ready
 * timer starts when a player readies and ends the set when it runs out. A set that ends otherwise stops both. Time running
 * out within a game is the game-timer area's, apart from forfeiting the set (`SetForfeits`).
 */
describe('The timers between the games of a best-of-three set', function () {
    serverIntegration(function (contextRef) {
        describe('the transition timer', function () {
            it('moves the players on to the next game 30 seconds after a game that does not decide the set, as it announced', async function () {
                const { harness } = contextRef;
                const lobby = await startPublicSetAsync(harness);
                const { owner, guest } = lobby;

                await guest.concedeAsync();

                expect(owner.lobbyChatLines).toContain(transitionAnnounced);

                await harness.clock.advanceToDeadlineAsync(30_000, {
                    justBefore: () => {
                        expect(owner.setHistory.currentGameNumber).toBe(1);
                        expect(owner.lobbyState.gameOngoing).withContext('still at the end of game 1')
                            .toBeTrue();
                    },
                    atDeadline: () => {
                        for (const client of [owner, guest]) {
                            expect(client.lobbyChatLines).withContext(client.id)
                                .toContain('Time expired. Proceeding to game 2.');
                            expect(client.setHistory.currentGameNumber).withContext(client.id)
                                .toBe(2);
                            expect(client.lobbyState.gameOngoing).withContext(client.id)
                                .toBeFalse();
                        }
                    },
                });
            });

            it('does nothing more once both players have confirmed going on before the 30 seconds are up', async function () {
                const { harness } = contextRef;
                const lobby = await timedSetAtSecondGameAsync(harness);
                const { owner } = lobby;

                await harness.clock.advanceAsync(30_000);

                expect(owner.lobbyChatLines).toContain('Both players confirmed. Proceeding to game 2.');
                expect(owner.lobbyChatLines.filter((line) => line.startsWith('Time expired'))).toEqual([]);
                expect(owner.setHistory.currentGameNumber).toBe(2);
            });

            it('does not start after the game that decides the set', async function () {
                const { harness } = contextRef;
                const lobby = await timedSetAtSecondGameAsync(harness);
                const { owner, guest } = lobby;
                await startNextGameAsync(lobby);

                await guest.concedeAsync();
                await harness.clock.advanceAsync(30_000);

                expect(owner.setHistory.setEndResult).toEqual({ endedReason: Bo3SetEndedReason.WonTwoGames });
                expect(owner.lobbyChatLines.filter((line) => line === transitionAnnounced).length).withContext('only after game 1')
                    .toBe(1);
                expect(owner.setHistory.currentGameNumber).toBe(2);
                expect(owner.lobbyState.gameOngoing).withContext('still at the end of the deciding game')
                    .toBeTrue();
            });

            it('does not start after a game in which the set is conceded', async function () {
                const { harness } = contextRef;
                const { owner, guest } = await startPublicSetAsync(harness);

                await guest.concedeBo3Async();
                await harness.clock.advanceAsync(30_000);

                expect(owner.lobbyChatLines).not.toContain(transitionAnnounced);
                expect(owner.setHistory.currentGameNumber).toBe(1);
                expect(owner.lobbyState.gameOngoing).withContext('still at the end of game 1')
                    .toBeTrue();
            });

            it('stops when the set is conceded after a game, leaving the players at that game', async function () {
                const { harness } = contextRef;
                const { owner, guest } = await startPublicSetAsync(harness);
                await guest.concedeAsync();

                await guest.concedeBo3Async();
                await harness.clock.advanceAsync(30_000);

                for (const client of [owner, guest]) {
                    expect(client.lobbyChatLines).withContext(client.id)
                        .not.toContain('Time expired. Proceeding to game 2.');
                    expect(client.setHistory.currentGameNumber).withContext(client.id)
                        .toBe(1);
                    expect(client.setHistory.setEndResult).withContext(client.id)
                        .toEqual(concededBy(guest));
                }
            });
        });

        describe('the ready timer', function () {
            it('starts when the first player readies, for 120 seconds from the lobby\'s start, and warns at 20 and 10 seconds left', async function () {
                const { harness } = contextRef;
                const { owner, guest } = await timedSetAtSecondGameAsync(harness);
                expect(guest.lobbyState.sideboardTimeoutStatus).withContext('before anyone readies')
                    .toBe(PlayerTimeRemainingStatus.NoAlert);

                await owner.setReadyStatusAsync(true);

                expect(guest.lobbyChatLines).toContain(readyTimerStarted(120));

                await harness.clock.advanceToDeadlineAsync(100_000, {
                    justBefore: () => {
                        expect(guest.lobbyState.sideboardTimeoutStatus).toBe(PlayerTimeRemainingStatus.NoAlert);
                    },
                    atDeadline: () => {
                        expect(guest.lobbyState.sideboardTimeoutStatus).toBe(PlayerTimeRemainingStatus.Warning);
                        expect(guest.lobbyChatLines).toContain(warningAnnounced);
                    },
                });
                await harness.clock.advanceToDeadlineAsync(10_000, {
                    justBefore: () => {
                        expect(guest.lobbyState.sideboardTimeoutStatus).toBe(PlayerTimeRemainingStatus.Warning);
                    },
                    atDeadline: () => {
                        expect(guest.lobbyState.sideboardTimeoutStatus).toBe(PlayerTimeRemainingStatus.Danger);
                        expect(guest.lobbyChatLines).toContain(dangerAnnounced);
                    },
                });
            });

            it('gives the first player to ready what is left of the 120 seconds since the lobby\'s start', async function () {
                const { harness } = contextRef;
                const { owner, guest } = await timedSetAtSecondGameAsync(harness);
                await harness.clock.advanceAsync(50_000);

                await guest.setReadyStatusAsync(true);

                expect(owner.lobbyChatLines).toContain(readyTimerStarted(70));
            });

            it('gives the first player to ready what is left of the 120 seconds since a conversion from best of one', async function () {
                const { harness } = contextRef;
                const { owner, guest } = await harness.startLiveGameAsync({ authenticated: true }, { authenticated: true });
                await guest.concedeAsync();
                await guest.requestRematchAsync(RematchMode.Bo1ConvertToBo3);
                await owner.rematchAsync();
                await harness.clock.advanceAsync(50_000);

                await guest.setReadyStatusAsync(true);

                expect(owner.lobbyChatLines).toContain(readyTimerStarted(70));
            });

            it('stops when neither player is ready any more, and starts again at the next ready, for at least 30 seconds', async function () {
                const { harness } = contextRef;
                const { owner, guest } = await timedSetAtSecondGameAsync(harness);
                await owner.setReadyStatusAsync(true);

                await owner.setReadyStatusAsync(false);

                expect(guest.lobbyChatLines).toContain(timerStopped);

                await harness.clock.advanceAsync(150_000);

                expect(guest.setHistory.setEndResult).withContext('the stopped timer ends nothing')
                    .toBeUndefined();
                expect(guest.lobbyChatLines).not.toContain(warningAnnounced);

                await guest.setReadyStatusAsync(true);

                expect(owner.lobbyChatLines).toContain(readyTimerStarted(30));
            });

            it('ends the set when it runs out with one player ready, naming the other as not having readied in time', async function () {
                const { harness } = contextRef;
                const { owner, guest } = await timedSetAtSecondGameAsync(harness);
                await owner.setReadyStatusAsync(true);

                await harness.clock.advanceToDeadlineAsync(120_000, {
                    justBefore: () => {
                        expect(owner.setHistory.setEndResult).toBeUndefined();
                    },
                    atDeadline: () => {
                        for (const client of [owner, guest]) {
                            expect(client.setHistory.setEndResult).withContext(client.id)
                                .toEqual({ endedReason: Bo3SetEndedReason.OnePlayerLobbyTimeout, timeoutPlayerId: guest.id });
                            expect(client.lobbyChatLines).withContext(client.id)
                                .toContain(`${guest.username} did not ready in time. The set has ended.`);
                        }
                    },
                });
            });

            it('stops when a player concedes the set, which stays conceded however long the lobby then waits', async function () {
                const { harness } = contextRef;
                const { owner, guest } = await timedSetAtSecondGameAsync(harness);
                await owner.setReadyStatusAsync(true);

                await owner.concedeBo3Async();
                await harness.clock.advanceAsync(150_000);

                for (const client of [owner, guest]) {
                    expect(client.setHistory.setEndResult).withContext(client.id)
                        .toEqual(concededBy(owner));
                    expect(client.lobbyChatLines).withContext(client.id)
                        .not.toContain(warningAnnounced);
                    expect(client.lobbyState.sideboardTimeoutStatus).withContext(client.id)
                        .toBe(PlayerTimeRemainingStatus.NoAlert);
                }
            });

            it('does not run in an untimed set', async function () {
                const { harness } = contextRef;
                const lobby = await startPrivateSetAsync(harness);
                const { owner, guest } = lobby;
                await guest.concedeAsync();
                await moveOnAsync(lobby);

                await owner.setReadyStatusAsync(true);
                await harness.clock.advanceAsync(150_000);

                expect(guest.lobbyChatLines.filter((line) => line.startsWith('Timer started'))).toEqual([]);
                expect(guest.lobbyState.sideboardTimeoutStatus).toBeUndefined();
                expect(guest.setHistory.setEndResult).toBeUndefined();
            });
        });
    }, { config: { actionTimersEnabled: true } });
});

import { randomUUID } from 'crypto';
import { serverIntegration } from '../../../helpers/server/ServerIntegrationHelper';
import type { ITestClientOptions, TestClient } from '../../../helpers/server/TestClient';

/**
 * How many games one account may start spectating. They are written out rather than imported from `GameServer`
 * because they decide what a player may do: changing one is a behaviour change that should fail a spec.
 */
const joinLimit = {
    windowSeconds: 10 * 60,

    /** For an account that has played a game, or was created before the server recorded whether it had. */
    perWindow: 15,

    /** For an account that has not played a game. */
    perWindowBeforeFirstGame: 5,
} as const;

const hasPlayed: ITestClientOptions = { authenticated: true, profile: { hasPlayedGame: true } };
const hasNotPlayed: ITestClientOptions = { authenticated: true, profile: { hasPlayedGame: false } };

/** An account created before the server recorded whether it has played: a seeded profile has no record of it. */
const predatesTheRecord: ITestClientOptions = { authenticated: true };

/** Registers `spectator` to spectate the game in `lobbyId`, `times` times over, expecting every one to be allowed. */
async function joinAsync(spectator: TestClient, lobbyId: string, times = 1): Promise<void> {
    for (let join = 1; join <= times; join++) {
        const response = await spectator.spectateGameAsync(lobbyId);
        expect(response.status).withContext(`join ${join} of ${times}: ${JSON.stringify(response.body)}`)
            .toBe(200);
    }
}

/** Expects `spectator` to be refused for the limit, and told to try again in `waitSeconds`. */
async function expectRefusedAsync(spectator: TestClient, lobbyId: string, waitSeconds: number): Promise<void> {
    const response = await spectator.spectateGameAsync(lobbyId);
    expect(response.status).withContext(JSON.stringify(response.body))
        .toBe(429);
    expect(response.headers['retry-after']).toBe(String(waitSeconds));
}

/**
 * The limit on `spectate-game` to how many games one account may start spectating within 10 minutes. Every join that
 * is allowed counts, another join of a game the account is already spectating included. A spectator reconnecting to
 * the game it registered for, as a page refresh does, is not a join.
 */
describe('Spectator join limit', function () {
    serverIntegration(function (contextRef) {
        describe('for an account that has played a game', function () {
            it('allows 15 joins of the same game within 10 minutes, and refuses the 16th with how long to wait', async function () {
                const { harness } = contextRef;
                const { lobbyId } = await harness.startLiveGameAsync();
                const spectator = harness.createClient(hasPlayed);

                await joinAsync(spectator, lobbyId, joinLimit.perWindow);
                const refused = await spectator.spectateGameAsync(lobbyId);

                expect(refused.status).toBe(429);
                expect(refused.headers['retry-after']).toBe(String(joinLimit.windowSeconds));
                expect(refused.body).toEqual({
                    success: false,
                    message: 'You have started spectating too many games recently. You can spectate another game in 10 minutes.',
                });
            });

            it('counts the joins of every game together, and each account apart', async function () {
                const { harness } = contextRef;
                const first = await harness.startLiveGameAsync();
                const second = await harness.startLiveGameAsync();
                const spectator = harness.createClient(hasPlayed);
                const otherSpectator = harness.createClient(hasPlayed);

                for (let join = 0; join < joinLimit.perWindow; join++) {
                    await joinAsync(spectator, join % 2 === 0 ? first.lobbyId : second.lobbyId);
                }

                await expectRefusedAsync(spectator, first.lobbyId, joinLimit.windowSeconds);
                await expectRefusedAsync(spectator, second.lobbyId, joinLimit.windowSeconds);
                await joinAsync(otherSpectator, first.lobbyId);
            });

            it('allows another join as each earlier one turns 10 minutes old', async function () {
                const { harness } = contextRef;
                const { lobbyId } = await harness.startLiveGameAsync();
                const spectator = harness.createClient(hasPlayed);

                await joinAsync(spectator, lobbyId, 10);
                await harness.clock.advanceAsync(4 * 60 * 1000);
                await joinAsync(spectator, lobbyId, 5);
                await expectRefusedAsync(spectator, lobbyId, 6 * 60);

                await harness.clock.advanceToDeadlineAsync(6 * 60 * 1000, {
                    justBefore: () => expectRefusedAsync(spectator, lobbyId, 1),
                    atDeadline: async () => {
                        // the first 10 joins no longer count, and the 5 made 4 minutes in still do
                        await joinAsync(spectator, lobbyId, 10);
                        await expectRefusedAsync(spectator, lobbyId, 4 * 60);
                    },
                });
            });

            it('does not count a request it refuses, for the limit or for another reason', async function () {
                const { harness } = contextRef;
                const { lobbyId } = await harness.startLiveGameAsync();
                const spectator = harness.createClient(hasPlayed);

                for (let attempt = 0; attempt < 3; attempt++) {
                    const noSuchGame = await spectator.spectateGameAsync(randomUUID());
                    expect(noSuchGame.status).toBe(404);
                }
                await joinAsync(spectator, lobbyId, joinLimit.perWindow);

                await harness.clock.advanceAsync(60 * 1000);
                for (let attempt = 0; attempt < 3; attempt++) {
                    await expectRefusedAsync(spectator, lobbyId, 9 * 60);
                }

                // once the 15 joins are 10 minutes old, none of the refusals made since are left to count
                await harness.clock.advanceAsync(9 * 60 * 1000);
                await joinAsync(spectator, lobbyId, joinLimit.perWindow);
                await expectRefusedAsync(spectator, lobbyId, joinLimit.windowSeconds);
            });

            it('leaves the account it refuses registered for the game it was spectating', async function () {
                const { harness } = contextRef;
                const watched = await harness.startLiveGameAsync();
                const other = await harness.startLiveGameAsync();
                const spectator = harness.createClient(hasPlayed);
                await joinAsync(spectator, watched.lobbyId, joinLimit.perWindow);

                await expectRefusedAsync(spectator, other.lobbyId, joinLimit.windowSeconds);
                await spectator.connectAsync({ spectator: true });

                expect(spectator.isConnected).toBeTrue();
                expect(watched.owner.gameState.spectatorSummary).toEqual({ count: 1 });
            });

            it('does not count a spectator reconnecting to the game it registered for, as a page refresh does', async function () {
                const { harness } = contextRef;
                const { lobbyId } = await harness.startLiveGameAsync();
                const spectator = harness.createClient(hasPlayed);
                await joinAsync(spectator, lobbyId);
                await spectator.connectAsync({ spectator: true });

                for (let refresh = 0; refresh < joinLimit.perWindow; refresh++) {
                    await spectator.disconnectTransportAsync();
                    await spectator.connectAsync({ spectator: true });
                    expect(spectator.gameState).withContext(`after refresh ${refresh + 1}`)
                        .toBeDefined();
                }

                await joinAsync(spectator, lobbyId, joinLimit.perWindow - 1);
                await expectRefusedAsync(spectator, lobbyId, joinLimit.windowSeconds);
            });
        });

        describe('for an account created before the server recorded whether it has played', function () {
            it('allows 15 joins within 10 minutes, as for one that has played', async function () {
                const { harness } = contextRef;
                const { lobbyId } = await harness.startLiveGameAsync();
                const spectator = harness.createClient(predatesTheRecord);
                expect(harness.db.profiles.get(spectator.id)).withContext('the profile has no record of whether it has played')
                    .not.toEqual(jasmine.objectContaining({ hasPlayedGame: jasmine.anything() }));

                await joinAsync(spectator, lobbyId, joinLimit.perWindow);

                await expectRefusedAsync(spectator, lobbyId, joinLimit.windowSeconds);
            });
        });

        describe('for an account that has not played a game', function () {
            it('allows 5 joins within 10 minutes, and refuses the 6th', async function () {
                const { harness } = contextRef;
                const { lobbyId } = await harness.startLiveGameAsync();
                const spectator = harness.createClient(hasNotPlayed);

                await joinAsync(spectator, lobbyId, joinLimit.perWindowBeforeFirstGame);

                await expectRefusedAsync(spectator, lobbyId, joinLimit.windowSeconds);
            });

            it('records the first game the account plays as it starts, which raises its limit to 15', async function () {
                const { harness } = contextRef;
                const { lobbyId } = await harness.startLiveGameAsync();
                const newcomer = harness.createClient(hasNotPlayed);
                await joinAsync(newcomer, lobbyId, joinLimit.perWindowBeforeFirstGame);
                await expectRefusedAsync(newcomer, lobbyId, joinLimit.windowSeconds);

                const ownGame = await harness.startLiveGameAsync(newcomer);
                expect(harness.db.profiles.get(newcomer.id).hasPlayedGame).toBeTrue();
                await ownGame.guest.concedeAsync();

                // the joins it made before still count, against the higher limit
                await joinAsync(newcomer, lobbyId, joinLimit.perWindow - joinLimit.perWindowBeforeFirstGame);
                await expectRefusedAsync(newcomer, lobbyId, joinLimit.windowSeconds);
            });

            it('starts the game when recording it fails, and records the account\'s next game instead', async function () {
                const { harness } = contextRef;
                const { lobbyId } = await harness.startLiveGameAsync();
                const newcomer = harness.createClient(hasNotPlayed);

                harness.db.failUserProfileUpdates = true;
                const failedToRecord = await harness.startLiveGameAsync(newcomer);
                expect(newcomer.gameState).withContext('the game started')
                    .toBeDefined();
                expect(harness.db.profiles.get(newcomer.id).hasPlayedGame).toBeFalse();
                await failedToRecord.guest.concedeAsync();
                await joinAsync(newcomer, lobbyId, joinLimit.perWindowBeforeFirstGame);
                await expectRefusedAsync(newcomer, lobbyId, joinLimit.windowSeconds);

                harness.db.failUserProfileUpdates = false;
                await harness.startLiveGameAsync(newcomer);

                expect(harness.db.profiles.get(newcomer.id).hasPlayedGame).toBeTrue();
            });
        });
    });
});

import { serverIntegration } from '../../../helpers/server/ServerIntegrationHelper';
import type { ILobbyWithGuest, ServerTestHarness } from '../../../helpers/server/ServerTestHarness';
import type { ITestClientOptions, TestClient } from '../../../helpers/server/TestClient';

/**
 * How many clock hours in any 24 one account may spend spectating. Written out rather than imported from `GameServer`
 * because it decides what a player may do: changing it is a behaviour change that should fail a spec.
 */
const maxSpectatingHours = 18;

const hourMs = 60 * 60 * 1000;
const loggedIn: ITestClientOptions = { authenticated: true };

/** A game in progress between two logged-in players, so either can change the game by chatting in it. */
async function startGameAsync(harness: ServerTestHarness): Promise<ILobbyWithGuest> {
    return await harness.startLiveGameAsync(loggedIn, loggedIn);
}

/**
 * Makes `game` change, which sends it to everyone watching: a player's line in the game chat. That is also activity,
 * so the server does not close the game as abandoned while a spec moves the clock on by hours.
 */
async function changeGameAsync(game: ILobbyWithGuest, message = 'still playing'): Promise<void> {
    await game.owner.sendGameChatAsync(message);
}

/** Has `spectator` start watching `game`: it registers, then connects, and is sent the game. */
async function startWatchingAsync(spectator: TestClient, game: ILobbyWithGuest): Promise<void> {
    const response = await spectator.spectateGameAsync(game.lobbyId);
    expect(response.status).withContext(JSON.stringify(response.body))
        .toBe(200);
    await spectator.connectAsync({ spectator: true });
    expect(spectator.isConnected).toBeTrue();
}

/**
 * Lets `hours` clock hours pass, from the start of the current one, with `game` changing at the start of each (so anyone
 * watching it is sent it in each hour). Ends at the start of the hour after the last.
 */
async function playThroughHoursAsync(harness: ServerTestHarness, game: ILobbyWithGuest, hours: number): Promise<void> {
    for (let hour = 0; hour < hours; hour++) {
        await changeGameAsync(game);
        await harness.clock.advanceAsync(hourMs);
    }
}

/** Expects `spectator` to be refused a join for the hours limit, and told to try again in `waitSeconds`. */
async function expectJoinRefusedAsync(spectator: TestClient, game: ILobbyWithGuest, waitSeconds: number): Promise<void> {
    const response = await spectator.spectateGameAsync(game.lobbyId);
    expect(response.status).withContext(JSON.stringify(response.body))
        .toBe(429);
    expect(response.headers['retry-after']).toBe(String(waitSeconds));
}

/**
 * The limit on how many clock hours in any 24 one account may spend spectating: 18, the current hour included. An hour
 * counts once the account is sent a game it is watching during it, which happens each time the game changes, so
 * watching one long game counts as much as moving between games. At the limit the account is refused a new game to
 * spectate, and a reconnect to the one it is watching, until enough of those hours are 24 hours old. The spectating it
 * is doing is left alone.
 *
 * The test clock starts at the start of a clock hour, which these specs call hour 0.
 */
describe('Spectating hours limit', function () {
    serverIntegration(function (contextRef) {
        it('refuses a join once the account has watched in 18 of the last 24 hours, counting each hour it was sent the game', async function () {
            const { harness } = contextRef;
            const watched = await startGameAsync(harness);
            const spectator = harness.createClient(loggedIn);

            // one game, joined once, watched through hours 0 to 17
            await startWatchingAsync(spectator, watched);
            await playThroughHoursAsync(harness, watched, maxSpectatingHours - 1);
            await changeGameAsync(watched);
            await harness.clock.advanceAsync(hourMs / 2);

            const another = await startGameAsync(harness);
            const refused = await spectator.spectateGameAsync(another.lobbyId);

            // until hour 0 is 24 hours old, at the start of hour 24
            expect(refused.status).toBe(429);
            expect(refused.headers['retry-after']).toBe(String(6.5 * 60 * 60));
            expect(refused.body).toEqual({
                success: false,
                message: 'You have spectated games for most of the last 24 hours. You can spectate again in 6 hours and 30 minutes.',
            });
            await startWatchingAsync(harness.createClient(loggedIn), another);
        });

        it('allows an account that has watched in 17 of the last 24 hours, counting an hour once however much it watched', async function () {
            const { harness } = contextRef;
            const watched = await startGameAsync(harness);
            const spectator = harness.createClient(loggedIn);
            await startWatchingAsync(spectator, watched);

            for (let hour = 0; hour < maxSpectatingHours - 1; hour++) {
                await changeGameAsync(watched);
                await harness.clock.advanceAsync(hourMs / 2);
                await changeGameAsync(watched);
                await harness.clock.advanceAsync(hourMs / 2);
            }

            await startWatchingAsync(spectator, await startGameAsync(harness));
        });

        it('counts the hours within the last 24 whether or not they are in a row, until each is 24 hours old', async function () {
            const { harness } = contextRef;
            const watched = await startGameAsync(harness);
            const spectator = harness.createClient(loggedIn);

            // hours 0 to 8 watching, 9 to 14 away, then 15 to 23 watching again: 18 hours
            await startWatchingAsync(spectator, watched);
            await playThroughHoursAsync(harness, watched, 9);
            await spectator.manualDisconnectAsync();
            await playThroughHoursAsync(harness, watched, 6);
            await startWatchingAsync(spectator, watched);
            await playThroughHoursAsync(harness, watched, 8);
            await changeGameAsync(watched);

            // until hour 0 is 24 hours old
            await expectJoinRefusedAsync(spectator, watched, 60 * 60);
            await harness.clock.advanceToDeadlineAsync(hourMs, {
                justBefore: () => expectJoinRefusedAsync(spectator, watched, 1),
                atDeadline: async () => {
                    const allowed = await spectator.spectateGameAsync(watched.lobbyId);
                    expect(allowed.status).withContext(JSON.stringify(allowed.body))
                        .toBe(200);
                },
            });
        });

        it('keeps sending the game to a spectator watching at the limit, but refuses it a reconnect and says why', async function () {
            const { harness } = contextRef;
            const watched = await startGameAsync(harness);
            const spectator = harness.createClient(loggedIn);
            await startWatchingAsync(spectator, watched);
            await playThroughHoursAsync(harness, watched, maxSpectatingHours);

            // hour 18: still watching, which also counts the hour
            await changeGameAsync(watched, 'the game goes on');
            expect(spectator.isConnected).toBeTrue();
            expect(spectator.gameChat.map((line) => line.text)).toContain('the game goes on');

            // a refresh: until hour 1 is 24 hours old, since hours 1 to 18 are 18 hours
            await spectator.disconnectTransportAsync();
            await spectator.attemptConnectAsync({ spectator: true });

            expect(spectator.isConnected).toBeFalse();
            expect(spectator.connectionErrors).toEqual(['You have spectated games for most of the last 24 hours. You can spectate again in 7 hours.']);
        });
    });
});

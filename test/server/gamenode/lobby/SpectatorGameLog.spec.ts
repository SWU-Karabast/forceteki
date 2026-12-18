import { RematchMode } from '../../../../server/game/core/Constants';
import { UndoMode } from '../../../../server/game/core/snapshot/SnapshotManager';
import { SpectatorView } from '../../../../server/gamenode/SpectatorView';
import type { IChatEntry } from '../../../helpers/server/ChatEntries';
import { serverIntegration } from '../../../helpers/server/ServerIntegrationHelper';
import type { ILobbyWithGuest, ServerTestHarness } from '../../../helpers/server/ServerTestHarness';
import type { ITestClientOptions, TestClient } from '../../../helpers/server/TestClient';

const loggedIn: ITestClientOptions = { authenticated: true };

// players with names that appear nowhere else in a game, so a line can be read by seat by swapping the names out
const wyvernquill: ITestClientOptions = { authenticated: true, username: 'Wyvernquill' };
const marrowpike: ITestClientOptions = { authenticated: true, username: 'Marrowpike' };

const { LogEntriesBeforeJoin } = SpectatorView;

/**
 * The game log a spectator is sent (`Game.startMessageLogAt`, `SpectatorView.logStartForJoiningSpectator`). One who joins
 * a game under way is sent only the last entries logged before they joined, and numbers the log from the first of them,
 * so that nothing logged earlier is sent to them, even when asked for again (`retransmitGameMessages`). One already
 * watching when a game begins is sent all of it.
 */
describe('A spectator\'s game log', function () {
    /** `spectator`, or a new logged-in client, registered to spectate the game in `lobbyId` and connected to it. */
    async function connectedSpectatorAsync(harness: ServerTestHarness, lobbyId: string, spectator = harness.createClient(loggedIn)): Promise<TestClient> {
        const response = await spectator.spectateGameAsync(lobbyId);
        expect(response.status).withContext(JSON.stringify(response.body))
            .toBe(200);
        await spectator.connectAsync({ spectator: true });
        return spectator;
    }

    /** Plays a game that has just started through its setup and its first action phase, by which point it has logged more than a joining spectator is shown. */
    async function playPastLogEntriesBeforeJoinAsync(harness: ServerTestHarness, { owner, guest }: ILobbyWithGuest): Promise<void> {
        const { active, waiting } = await harness.playThroughSetupAsync(owner, guest);
        await active.clickButtonAsync('Pass');
        await waiting.clickButtonAsync('Pass');
        expect(owner.gameChat.length).withContext('the game log so far')
            .toBeGreaterThan(LogEntriesBeforeJoin);
    }

    /** A live game whose log is longer than a joining spectator is shown. */
    async function gameWithLongLogAsync(harness: ServerTestHarness): Promise<ILobbyWithGuest> {
        const lobby = await harness.startLiveGameAsync(wyvernquill, marrowpike);
        await playPastLogEntriesBeforeJoinAsync(harness, lobby);
        return lobby;
    }

    function texts(entries: IChatEntry[]): string[] {
        return entries.map((entry) => entry.text);
    }

    /** The text of each of a player's entries as a spectator is sent it, each player named by seat. */
    function textsBySeat(entries: IChatEntry[], players: TestClient[]): string[] {
        return entries.map((entry) => players.reduce((text, player) => text.split(player.username).join(player.spectatorSeat.name), entry.text));
    }

    /** The first game state `client` was sent on its current socket. */
    function firstGameState(client: TestClient): any {
        return client.receivedEvents('gamestate')[0].args[0];
    }

    serverIntegration(function (contextRef) {
        it('is sent the last entries logged before it joined, numbered from the first of them', async function () {
            const { harness } = contextRef;
            const { owner, guest, lobbyId } = await gameWithLongLogAsync(harness);
            const logBeforeJoin = owner.gameChat;

            const spectator = await connectedSpectatorAsync(harness, lobbyId);

            expect(firstGameState(spectator).messageOffset).toBe(0);
            expect(firstGameState(spectator).totalMessages).toBe(LogEntriesBeforeJoin);
            expect(texts(spectator.gameChat)).toEqual(textsBySeat(logBeforeJoin.slice(-LogEntriesBeforeJoin), [owner, guest]));
        });

        it('does not count the players\' chat among those entries, but is sent it in its place, redacted', async function () {
            const { harness } = contextRef;
            const { owner, guest, lobbyId } = await gameWithLongLogAsync(harness);
            await owner.sendGameChatAsync('good luck');
            await guest.sendGameChatAsync('you too');

            const spectator = await connectedSpectatorAsync(harness, lobbyId);

            expect(spectator.gameChat.filter((entry) => !entry.redacted).length).toBe(LogEntriesBeforeJoin);
            expect(spectator.gameChat.slice(-2).map((entry) => entry.redacted)).withContext('the chat, last')
                .toEqual(['playerChat', 'playerChat']);
            expect(firstGameState(spectator).totalMessages).toBe(LogEntriesBeforeJoin + 2);
        });

        it('is sent everything when it joins a game that has logged no more than that', async function () {
            const { harness } = contextRef;
            const { owner, guest, lobbyId } = await harness.startLiveGameAsync(wyvernquill, marrowpike);
            await harness.playThroughSetupAsync(owner, guest);
            expect(owner.gameChat.length).withContext('the game log so far')
                .toBeLessThanOrEqual(LogEntriesBeforeJoin);

            const spectator = await connectedSpectatorAsync(harness, lobbyId);

            expect(texts(spectator.gameChat)).toEqual(textsBySeat(owner.gameChat, [owner, guest]));
        });

        it('is resent only entries from where its log starts, however far back it asks', async function () {
            const { harness } = contextRef;
            const { lobbyId } = await gameWithLongLogAsync(harness);
            const spectator = await connectedSpectatorAsync(harness, lobbyId);
            const sent = spectator.receivedEvents('gamestate').flatMap((e) => e.args[0].newMessages);

            await spectator.retransmitGameMessagesAsync(-100, 1000);

            const responses = spectator.receivedEvents('retransmitResponse');
            expect(responses.length).toBe(1);
            expect(responses[0].args[0]).toEqual({ messages: sent, startIndex: 0, totalCount: LogEntriesBeforeJoin });
        });

        it('keeps where its log starts when it drops and comes back inside the grace window', async function () {
            const { harness } = contextRef;
            const { lobbyId } = await gameWithLongLogAsync(harness);
            const spectator = await connectedSpectatorAsync(harness, lobbyId);
            const sentBeforeDrop = texts(spectator.gameChat);
            await spectator.disconnectTransportAsync();
            await harness.clock.advanceAsync(10_000);

            // a reloaded client has no copy of the log, so it asks for everything before what it is sent next
            await spectator.connectAsync({ spectator: true });
            await spectator.retransmitGameMessagesAsync(0, firstGameState(spectator).messageOffset);

            expect(firstGameState(spectator).messageOffset).toBe(LogEntriesBeforeJoin);
            expect(texts(spectator.resentGameChat)).toEqual(sentBeforeDrop);
        });

        it('starts its log again, from later on, when it comes back after the grace window', async function () {
            const { harness } = contextRef;
            const lobby = await harness.startLiveGameAsync(wyvernquill, marrowpike);
            const { owner, guest, lobbyId } = lobby;
            const spectator = await connectedSpectatorAsync(harness, lobbyId);
            await spectator.disconnectTransportAsync();
            await harness.clock.advanceAsync(30_000);
            await playPastLogEntriesBeforeJoinAsync(harness, lobby);

            await connectedSpectatorAsync(harness, lobbyId, spectator);

            expect(firstGameState(spectator).messageOffset).toBe(0);
            expect(texts(spectator.gameChat)).toEqual(textsBySeat(owner.gameChat.slice(-LogEntriesBeforeJoin), [owner, guest]));
        });

        it('is sent, and can be resent, all of a game that begins while it is watching', async function () {
            const { harness } = contextRef;
            const lobby = await harness.startLiveGameAsync(wyvernquill, marrowpike);
            const { owner, guest, lobbyId } = lobby;
            const spectator = await connectedSpectatorAsync(harness, lobbyId);
            await guest.concedeAsync();
            await owner.requestRematchAsync(RematchMode.Regular);
            await guest.rematchAsync();
            await owner.setReadyStatusAsync(true);
            await guest.setReadyStatusAsync(true);
            await owner.startGameAsync();
            const nextGameId = owner.gameState.id;
            await playPastLogEntriesBeforeJoinAsync(harness, lobby);

            await spectator.retransmitGameMessagesAsync(0, 1000);

            const nextGameStates = spectator.receivedEvents('gamestate').map((e) => e.args[0])
                .filter((state) => state.id === nextGameId);
            expect(nextGameStates[0].messageOffset).toBe(0);
            expect(spectator.gameState.totalMessages).toBe(owner.gameState.totalMessages);
            expect(spectator.resentGameChat.length).toBe(owner.gameState.totalMessages);
        });

        it('stays in step with the game log through an undo back past the end of the game', async function () {
            const { harness } = contextRef;
            // a Wampa's attack defeats a 30-HP base with 26 damage on it, an end an undo can go back past
            const { lobbyId, player1, player2 } = await harness.startScriptedGameAsync({
                phase: 'action',
                player1: { groundArena: ['wampa'] },
                player2: { base: { card: 'kestro-city', damage: 26 } },
            }, { undoMode: UndoMode.Request });
            const spectator = await connectedSpectatorAsync(harness, lobbyId);

            await player1.clickCardAsync(player1.cardNamed('Wampa').uuid);
            await player1.clickCardAsync(player1.cardNamed('Kestro City', player2).uuid);
            const winnersAtTheEnd = spectator.gameState.winners;
            await player1.quickUndoAsync();
            await player2.clickButtonAsync('Allow');

            const states = spectator.receivedEvents('gamestate').map((e) => e.args[0]);
            for (let i = 1; i < states.length; i++) {
                expect(states[i].messageOffset).withContext(`state ${i} starts where the one before ended`)
                    .toBe(states[i - 1].messageOffset + states[i - 1].newMessages.length);
            }
            expect(spectator.gameState.totalMessages).toBe(spectator.gameChat.length);
            expect(winnersAtTheEnd).toEqual([player1.spectatorSeat.name]);
            expect(spectator.gameState.winners).withContext('the game goes on')
                .toEqual([]);
        });
    });
});

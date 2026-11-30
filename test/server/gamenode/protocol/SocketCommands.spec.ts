import { RematchMode } from '../../../../server/game/core/Constants';
import { Game } from '../../../../server/game/core/Game';
import { Lobby, LobbySettingKeys } from '../../../../server/gamenode/Lobby';
import type { ICommandRejection } from '../../../../server/gamenode/SocketCommands';
import { CommandRejectionReason, GameCommand, LobbyCommand, spectatorCommands } from '../../../../server/gamenode/SocketCommands';
import { premierBestOfThree } from '../../../helpers/server/MatchConfigs';
import type { IServerIntegrationContextRef } from '../../../helpers/server/ServerIntegrationHelper';
import { serverIntegration } from '../../../helpers/server/ServerIntegrationHelper';
import type { IServerLogWatch } from '../../../helpers/server/ServerLog';
import { watchServerLog } from '../../../helpers/server/ServerLog';
import type { ServerTestHarness } from '../../../helpers/server/ServerTestHarness';
import { initiativeChooserOf } from '../../../helpers/server/ServerTestHarness';
import type { TestClient } from '../../../helpers/server/TestClient';

/** A spec of one command: how a client comes to send it, and what it and the others in its lobby then receive. */
interface ICommandSpec {

    /** What the command does, as the spec's name says it. */
    does: string;
    runAsync: (harness: ServerTestHarness) => Promise<void>;
}

/**
 * What each command has:
 * - a spec here;
 * - `coveredBy`: the specs elsewhere that already show it taking effect;
 * - `held`: the security fix (cited by number only) whose spec will cover it, shown as pending until then;
 * - `waived`: why no spec can show it taking effect.
 */
type CommandEntry = ICommandSpec | { coveredBy: string } | { held: string } | { waived: string };

/** This player's own entry in their latest lobby state, which carries their deck and its errors. */
function ownLobbyEntry(client: TestClient): any {
    return client.lobbyState.users.find((user: { id: string }) => user.id === client.id);
}

const lobbyCommands: Record<LobbyCommand, CommandEntry> = {
    [LobbyCommand.ConcedeBo3]: {
        does: 'concedes the sender\'s best-of-three set',
        runAsync: async (harness) => {
            const { owner } = await harness.createLobbyWithGuestAsync({}, {}, { isPrivate: true, config: premierBestOfThree });

            await owner.concedeBo3Async();

            expect(owner.lobbyState.winHistory.setEndResult?.endedReason).toBe('concede');
        },
    },
    [LobbyCommand.MuteChat]: { coveredBy: 'ChatPermissions' },
    [LobbyCommand.ProceedToNextBo3Game]: {
        does: 'starts the next game of a set once both players have sent it',
        runAsync: async (harness) => {
            const { first: player, second: opponent } = await harness.startQuickGameAsync({ authenticated: true }, { authenticated: true }, premierBestOfThree);

            await player.concedeAsync();
            await player.proceedToNextBo3GameAsync();
            await opponent.proceedToNextBo3GameAsync();

            expect(player.lobbyState.winHistory.currentGameNumber).toBe(2);
        },
    },
    [LobbyCommand.Rematch]: {
        does: 'accepts the opponent\'s rematch request after a game, taking both players back to the lobby, neither of them ready',
        runAsync: async (harness) => {
            const { owner, guest } = await harness.startLiveGameAsync({}, {}, { isPrivate: true });
            await guest.concedeAsync();
            await guest.requestRematchAsync(RematchMode.Regular);

            await owner.rematchAsync();

            for (const client of [owner, guest]) {
                expect(client.lobbyState.gameOngoing).withContext(client.id)
                    .toBeFalse();
                expect(client.lobbyState.rematchRequest).withContext(client.id)
                    .toBeNull();
                expect(client.lobbyState.users.map((user: { ready: boolean }) => user.ready)).withContext(client.id)
                    .toEqual([false, false]);
            }
        },
    },
    [LobbyCommand.ReportScreenResolution]: {
        waived: 'nothing reaches a client: the answer to `requestScreenResolution` only writes a log line, which is the operations area\'s',
    },
    [LobbyCommand.RequestRematch]: {
        does: 'asks the opponent for a rematch after a game, as the opponent is shown it',
        runAsync: async (harness) => {
            const { owner, guest } = await harness.startLiveGameAsync({}, {}, { isPrivate: true });
            await guest.concedeAsync();

            await guest.requestRematchAsync(RematchMode.Regular);

            expect(owner.lobbyState.rematchRequest).toEqual({ initiator: guest.id, mode: RematchMode.Regular });
        },
    },
    [LobbyCommand.RetransmitGameMessages]: { coveredBy: 'SpectatorIdentity (a player\'s resent game log); a spectator\'s is below' },
    [LobbyCommand.SendChatMessage]: { coveredBy: 'ChatPermissions' },
    [LobbyCommand.SetReadyStatus]: {
        does: 'marks the sender ready, as the others in the lobby see it',
        runAsync: async (harness) => {
            const { owner, guest } = await harness.createLobbyWithGuestAsync();

            await guest.setReadyStatusAsync(true);

            expect(owner.lobbyState.users).toContain(jasmine.objectContaining({ id: guest.id, ready: true }));
        },
    },
    [LobbyCommand.StartGameAsync]: { coveredBy: 'ServerTestHarness (startLiveGameAsync fails unless the game starts)' },
    [LobbyCommand.SubmitReport]: { coveredBy: 'LobbyReports' },
    [LobbyCommand.TypingState]: { coveredBy: 'ChatPermissions' },
    [LobbyCommand.UpdateDeck]: {
        does: 'moves a copy of a card from the sender\'s deck to their sideboard and back, as their lobby state shows',
        runAsync: async (harness) => {
            const { owner } = await harness.createLobbyWithGuestAsync();
            const [card] = ownLobbyEntry(owner).deck.deck;
            const sideboardCount = () => ownLobbyEntry(owner).deck.sideboard?.find((entry: { id: string }) => entry.id === card.id)?.count ?? 0;
            const deckCount = () => ownLobbyEntry(owner).deck.deck.find((entry: { id: string }) => entry.id === card.id)?.count ?? 0;

            await owner.updateDeckAsync('Deck', card.id);

            expect(deckCount()).toBe(card.count - 1);
            expect(sideboardCount()).toBe(1);

            await owner.updateDeckAsync('Sideboard', card.id);

            expect(deckCount()).toBe(card.count);
            expect(sideboardCount()).toBe(0);
        },
    },
    [LobbyCommand.UpdateSetting]: {
        does: 'changes the owner\'s lobby setting, as the guest sees it',
        runAsync: async (harness) => {
            const { owner, guest } = await harness.createLobbyWithGuestAsync({}, {}, { isPrivate: true });
            const requestUndo = guest.lobbyState.settings.requestUndo;
            const allowSpectators = guest.lobbyState.settings.allowSpectators;

            await owner.updateSettingAsync(LobbySettingKeys.RequestUndo, !requestUndo);
            await owner.updateSettingAsync(LobbySettingKeys.AllowSpectators, !allowSpectators);

            expect(guest.lobbyState.settings).toEqual({ requestUndo: !requestUndo, allowSpectators: !allowSpectators });
        },
    },
};

const gameCommands: Record<GameCommand, CommandEntry> = {
    [GameCommand.CardClicked]: {
        does: 'selects the card the sender clicks in the setup\'s resource step, as their game state shows',
        runAsync: async (harness) => {
            const { owner, guest } = await harness.startLiveGameAsync();
            const { chooser, other } = initiativeChooserOf(owner, guest);
            await chooser.clickButtonAsync('Yourself');
            for (const player of [chooser, other]) {
                await player.clickButtonAsync('Keep');
            }
            const [card] = chooser.hand;
            expect(card.selected).toBeFalse();

            await chooser.clickCardAsync(card.uuid);

            expect(chooser.hand.find((inHand) => inHand.uuid === card.uuid)?.selected).toBeTrue();
        },
    },
    [GameCommand.Chat]: { coveredBy: 'ChatPermissions' },
    [GameCommand.Concede]: {
        does: 'ends the game, with the opponent the winner',
        runAsync: async (harness) => {
            const { owner, guest } = await harness.startLiveGameAsync();

            await guest.concedeAsync();

            expect(owner.gameState.winners).toEqual([owner.username]);
            expect(guest.gameState.winners).toEqual([owner.username]);
        },
    },
    [GameCommand.MenuButton]: { coveredBy: 'the timer specs, which play through prompts with clickButtonAsync' },
    [GameCommand.PerCardMenuButton]: {
        coveredBy: 'the engine\'s card specs: their harness calls `Game.perCardMenuButton` with the arguments `Lobby` passes it, which reach no other code',
    },
    [GameCommand.RollbackToSnapshot]: { coveredBy: 'ActionTimerPauses and TimedGames (quickUndoAsync); the undo area adds more' },
    [GameCommand.StatefulPromptResults]: {
        coveredBy: 'the engine\'s card specs: their harness calls `Game.statefulPromptResults` with the arguments `Lobby` passes it, which reach no other code',
    },
    [GameCommand.ToggleOptionSetting]: { held: 'V-40' },
};

/**
 * Every lobby command as a player's client sends it (the typed `TestClient` commands, with arguments it could send), so
 * that one sent from a spectator would take effect if the spectator's channel let it through.
 */
const sendLikeAPlayer: Record<LobbyCommand, (client: TestClient) => Promise<void>> = {
    [LobbyCommand.ConcedeBo3]: (client) => client.concedeBo3Async(),
    [LobbyCommand.MuteChat]: (client) => client.muteChatAsync(),
    [LobbyCommand.ProceedToNextBo3Game]: (client) => client.proceedToNextBo3GameAsync(),
    [LobbyCommand.Rematch]: (client) => client.rematchAsync(),
    [LobbyCommand.ReportScreenResolution]: (client) => client.reportScreenResolutionAsync(1920, 1080),
    [LobbyCommand.RequestRematch]: (client) => client.requestRematchAsync(RematchMode.Regular),
    [LobbyCommand.RetransmitGameMessages]: (client) => client.retransmitGameMessagesAsync(0, 1),
    [LobbyCommand.SendChatMessage]: (client) => client.sendChatMessageAsync('hello'),
    [LobbyCommand.SetReadyStatus]: (client) => client.setReadyStatusAsync(true),
    [LobbyCommand.StartGameAsync]: (client) => client.startGameAsync(),
    [LobbyCommand.SubmitReport]: (client) => client.submitBugReportAsync('a bug'),
    [LobbyCommand.TypingState]: (client) => client.typingStateAsync(true),
    [LobbyCommand.UpdateDeck]: (client) => client.updateDeckAsync('Deck', 'SOR_005'),
    [LobbyCommand.UpdateSetting]: (client) => client.updateSettingAsync(LobbySettingKeys.AllowSpectators, false),
};

/** An `it` for each command with a spec here, and a pending one for each held for a security fix. */
function defineCommandSpecs(contextRef: IServerIntegrationContextRef, entries: Record<string, CommandEntry>): void {
    for (const [command, entry] of Object.entries(entries)) {
        if ('runAsync' in entry) {
            it(`${command} ${entry.does}`, async function () {
                await entry.runAsync(contextRef.harness);
            });
        } else if ('held' in entry) {
            xit(`${command} takes effect (held: ${entry.held})`);
        }
    }
}

/** The number of events each client has received so far. */
function eventCounts(clients: TestClient[]): number[] {
    return clients.map((client) => client.receivedEvents().length);
}

/** Expects each refusal to have been logged as a warning, and nothing as an error: a client's mistake is not the server's. */
function expectLoggedAsWarnings(log: IServerLogWatch, rejections: ICommandRejection[]): void {
    expect(log.errors).not.toHaveBeenCalled();
    for (const { command, reason } of rejections) {
        expect(log.warnings).toHaveBeenCalledWith(jasmine.stringContaining(`refused command '${command}' (${reason})`), jasmine.anything());
    }
}

/**
 * The commands a client sends on its socket (`SocketCommands`): that each names a method that exists, that each takes
 * effect when sent the way the client sends it, what a spectator may send, and what becomes of a command a channel does
 * not know or cannot use now. The protocol-surface area's rows P1, P3 to P6, P12 and P15. Every command has an entry in the tables above, so a new one
 * fails to compile until it has a spec or says where its spec is.
 */
describe('Socket commands', function () {
    describe('the command lists', function () {
        // these read the code rather than the wire: a renamed method would otherwise silently disable its command
        it('name only methods of Lobby', function () {
            const notMethods = Object.values(LobbyCommand).filter((command) => typeof Reflect.get(Lobby.prototype, command) !== 'function');

            expect(notMethods).toEqual([]);
        });

        it('answer each spectator command with a method of Lobby, and only lobby commands', function () {
            const notMethods = [...spectatorCommands.values()].filter((method) => typeof Reflect.get(Lobby.prototype, method) !== 'function');
            const notLobbyCommands = [...spectatorCommands.keys()].filter((command) => !Object.values<string>(LobbyCommand).includes(command));

            expect(notMethods).toEqual([]);
            expect(notLobbyCommands).toEqual([]);
        });

        it('name only methods of Game', function () {
            const notMethods = Object.values(GameCommand).filter((command) => typeof Reflect.get(Game.prototype, command) !== 'function');

            expect(notMethods).toEqual([]);
        });
    });

    serverIntegration(function (contextRef) {
        describe('each lobby command', function () {
            defineCommandSpecs(contextRef, lobbyCommands);
        });

        describe('each game command', function () {
            defineCommandSpecs(contextRef, gameCommands);
        });

        describe('from a spectator', function () {
            /** A live game, with the two players through the setup, and a spectator watching it. */
            async function watchedGameAsync() {
                const { harness } = contextRef;
                const { lobbyId, owner, guest } = await harness.startLiveGameAsync();
                await harness.playThroughSetupAsync(owner, guest);
                const spectator = harness.createClient({ authenticated: true });
                expect((await spectator.spectateGameAsync(lobbyId)).status).toBe(200);
                await spectator.connectAsync({ spectator: true });
                return { owner, guest, spectator };
            }

            it('answers retransmitGameMessages with the game log it was sent', async function () {
                const { spectator } = await watchedGameAsync();
                const sent = spectator.receivedEvents('gamestate').flatMap((e) => e.args[0].newMessages);
                expect(sent.length).toBeGreaterThan(0);

                await spectator.retransmitGameMessagesAsync(0, sent.length);

                const responses = spectator.receivedEvents('retransmitResponse');
                expect(responses.length).toBe(1);
                expect(responses[0].args[0]).toEqual({ messages: sent, startIndex: 0, totalCount: sent.length });
            });

            it('refuses every other lobby command, and one naming a server-internal method, changing nothing', async function () {
                const { owner, guest, spectator } = await watchedGameAsync();
                const before = eventCounts([owner, guest]);
                const refused = [...Object.values(LobbyCommand).filter((command) => !spectatorCommands.has(command)), 'cleanLobby'];
                const log = watchServerLog();

                for (const [command, send] of Object.entries(sendLikeAPlayer)) {
                    if (!spectatorCommands.has(command)) {
                        await send(spectator);
                    }
                }
                // would empty the lobby's user list if it ran
                await spectator.sendLobbyMessageAsync('cleanLobby');

                const expected = refused.map((command) => ({ command, reason: CommandRejectionReason.UnknownCommand }));
                expect(spectator.rejections).toEqual(expected);
                expectLoggedAsWarnings(log, expected);
                expect(eventCounts([owner, guest])).toEqual(before);
                expect(owner.gameState.winners).toEqual([]);
            });

            it('refuses retransmitGameMessages with indices that are not whole numbers', async function () {
                const { owner, spectator } = await watchedGameAsync();
                const ownerEvents = owner.receivedEvents().length;
                const log = watchServerLog();

                await spectator.sendLobbyMessageAsync(LobbyCommand.RetransmitGameMessages, 'first', 'last');

                const expected = [{ command: LobbyCommand.RetransmitGameMessages, reason: CommandRejectionReason.InvalidArguments }];
                expect(spectator.rejections).toEqual(expected);
                expect(spectator.receivedEvents('retransmitResponse')).toEqual([]);
                expectLoggedAsWarnings(log, expected);
                expect(owner.receivedEvents().length).toBe(ownerEvents);
            });

            it('has no game channel, so a game command is dropped before it reaches the server', async function () {
                const { owner, guest, spectator } = await watchedGameAsync();
                const before = eventCounts([owner, guest, spectator]);

                for (const command of Object.values(GameCommand)) {
                    await spectator.sendGameMessageAsync(command);
                }

                expect(eventCounts([owner, guest, spectator])).toEqual(before);
                expect(owner.gameState.winners).toEqual([]);
            });
        });

        describe('a command for a game, sent while the lobby has none', function () {
            it('is refused, changing nothing: a game command, or a request for the game log', async function () {
                const { owner, guest } = await contextRef.harness.createLobbyWithGuestAsync({}, {}, { isPrivate: true });
                const log = watchServerLog();

                await owner.concedeAsync();
                await owner.sendGameMessageAsync(GameCommand.CardClicked, 'Card_1');
                await owner.retransmitGameMessagesAsync(0, 10);

                const expected = [GameCommand.Concede, GameCommand.CardClicked, LobbyCommand.RetransmitGameMessages]
                    .map((command) => ({ command, reason: CommandRejectionReason.NoGame }));
                expect(owner.rejections).toEqual(expected);
                expect(guest.rejections).toEqual([]);
                expectLoggedAsWarnings(log, expected);
                for (const client of [owner, guest]) {
                    expect(client.receivedEvents('gamestate')).withContext(client.id)
                        .toEqual([]);
                    expect(client.receivedEvents('retransmitResponse')).withContext(client.id)
                        .toEqual([]);
                    expect(client.lobbyState.gameOngoing).withContext(client.id)
                        .toBeFalse();
                }
            });
        });

        describe('a command the channel does not know', function () {
            it('is refused on the lobby channel, even when it names a server-internal method, and nobody else is sent anything', async function () {
                const { owner, guest } = await contextRef.harness.createLobbyWithGuestAsync({}, {}, { isPrivate: true });
                const guestEvents = guest.receivedEvents().length;
                const log = watchServerLog();

                // would empty the lobby's user list if it ran
                await owner.sendLobbyMessageAsync('cleanLobby');

                const expected = [{ command: 'cleanLobby', reason: CommandRejectionReason.UnknownCommand }];
                expect(owner.rejections).toEqual(expected);
                expectLoggedAsWarnings(log, expected);
                expect(guest.receivedEvents().length).toBe(guestEvents);

                await guest.sendChatMessageAsync('still here');
                expect(owner.lobbyChatFrom(guest)).toEqual(['still here']);
            });

            it('is refused on the game channel, even when it names a server-internal method, and nobody else is sent anything', async function () {
                const { harness } = contextRef;
                const { first: player, second: opponent } = await harness.startQuickGameAsync();
                const opponentEvents = opponent.receivedEvents().length;
                const log = watchServerLog();

                // would add to an arbitrary field on the player and log "sets allowlistProbe to ..." if it ran
                await player.sendGameMessageAsync('changeStat', 'allowlistProbe', 5);

                const expected = [{ command: 'changeStat', reason: CommandRejectionReason.UnknownCommand }];
                expect(player.rejections).toEqual(expected);
                expectLoggedAsWarnings(log, expected);
                expect(opponent.receivedEvents().length).toBe(opponentEvents);
            });

            it('includes resetActionTimer, which the client no longer sends', async function () {
                const { harness } = contextRef;
                const { first: player, second: opponent } = await harness.startQuickGameAsync();
                const opponentEvents = opponent.receivedEvents().length;

                await player.sendGameMessageAsync('resetActionTimer');

                expect(player.rejections).toEqual([{ command: 'resetActionTimer', reason: CommandRejectionReason.UnknownCommand }]);
                expect(opponent.receivedEvents().length).toBe(opponentEvents);
            });

            it('is cut to 64 characters when the sender is told it', async function () {
                const { harness } = contextRef;
                const { first: player } = await harness.startQuickGameAsync();

                await player.sendGameMessageAsync('x'.repeat(1_000));

                expect(player.rejections).toEqual([{ command: 'x'.repeat(64), reason: CommandRejectionReason.UnknownCommand }]);
            });
        });
    });
});

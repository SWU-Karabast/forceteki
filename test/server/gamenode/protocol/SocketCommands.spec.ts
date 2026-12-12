import { PlayerOptionSetting, RematchMode } from '../../../../server/game/core/Constants';
import { Game } from '../../../../server/game/core/Game';
import { PromptType } from '../../../../server/game/core/gameSteps/PromptInterfaces';
import { Lobby } from '../../../../server/gamenode/Lobby';
import { GameCommand, LobbyCommand, LobbySettingKeys, spectatorCommands } from '../../../../server/gamenode/SocketCommands';
import { DecklistSection } from '../../../../server/utils/deck/DeckInterfaces';
import { premierBestOfThree } from '../../../helpers/server/MatchConfigs';
import type { IServerIntegrationContextRef } from '../../../helpers/server/ServerIntegrationHelper';
import { serverIntegration } from '../../../helpers/server/ServerIntegrationHelper';
import type { ServerTestHarness } from '../../../helpers/server/ServerTestHarness';
import { initiativeChooserOf } from '../../../helpers/server/ServerTestHarness';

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
 * - `held`: the V-number of the work its spec waits on, shown as pending until then;
 * - `waived`: why no spec can show it taking effect.
 */
type CommandEntry = ICommandSpec | { coveredBy: string } | { held: string } | { waived: string };

const lobbyCommands: Record<LobbyCommand, CommandEntry> = {
    [LobbyCommand.ConcedeBo3]: {
        does: 'concedes the set after its first game, as both players see it',
        runAsync: async (harness) => {
            const { first: player, second: opponent } = await harness.startQuickGameAsync({ authenticated: true }, { authenticated: true }, premierBestOfThree);
            await player.concedeAsync();

            await player.concedeBo3Async();

            for (const client of [player, opponent]) {
                expect(client.lobbyState.winHistory.setEndResult?.endedReason).withContext(client.id)
                    .toBe('concede');
            }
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
    [LobbyCommand.StartGameAsync]: {
        // the owner's, once both players are ready, is every `startLiveGameAsync`'s, which fails unless the game starts
        does: 'from the opponent of a player who asked for a quick rematch, starts the next game at once, as both players see it',
        runAsync: async (harness) => {
            const { owner, guest } = await harness.startLiveGameAsync({}, {}, { isPrivate: true });
            await guest.concedeAsync();
            const endedGameId = owner.gameState.id;
            await guest.requestRematchAsync(RematchMode.Reset);

            await owner.startGameAsync();

            for (const client of [owner, guest]) {
                expect(client.gameState.id).withContext(client.id)
                    .not.toBe(endedGameId);
                expect(client.gameState.winners).withContext(client.id)
                    .toEqual([]);
                expect(client.lobbyState.rematchRequest).withContext(client.id)
                    .toBeNull();
            }
        },
    },
    [LobbyCommand.SubmitReport]: { coveredBy: 'LobbyReports' },
    [LobbyCommand.TypingState]: { coveredBy: 'ChatPermissions' },
    [LobbyCommand.UpdateDeck]: {
        does: 'moves a copy of a card from the sender\'s deck to their sideboard and back, as their lobby state shows',
        runAsync: async (harness) => {
            const { owner } = await harness.createLobbyWithGuestAsync();
            const [card] = owner.ownLobbyEntry.deck.deck;
            const countIn = (section: 'deck' | 'sideboard') =>
                owner.ownLobbyEntry.deck[section]?.find((entry: { id: string }) => entry.id === card.id)?.count ?? 0;

            await owner.updateDeckAsync(DecklistSection.Deck, card.id);

            expect(countIn('deck')).toBe(card.count - 1);
            expect(countIn('sideboard')).toBe(1);

            await owner.updateDeckAsync(DecklistSection.Sideboard, card.id);

            expect(countIn('deck')).toBe(card.count);
            expect(countIn('sideboard')).toBe(0);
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
    [GameCommand.ToggleOptionSetting]: {
        does: 'turns on the sender\'s automatic choice of a lone target, so that their next such play asks them nothing',
        runAsync: async (harness) => {
            // a scripted game starts with the option off; the opponent's Wampa is the only unit Vanquish can defeat
            const { player1, player2 } = await harness.startScriptedGameAsync({
                phase: 'action',
                player1: { hand: ['vanquish'], resources: 20 },
                player2: { groundArena: ['wampa'] },
            });

            await player1.toggleOptionSettingAsync(PlayerOptionSetting.AutoSingleTarget, true);
            await player1.playFromHandAsync('Vanquish');

            expect(player2.unitsInPlayOf(player2)).toEqual([]);
            expect(player2.prompt.promptType).withContext('the opponent\'s action next, with no target to choose first')
                .toBe(PromptType.ActionWindow);
        },
    },
};

/** An `it` for each command with a spec here, and a pending one for each that is held. */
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

/**
 * The commands a client sends on its socket (`SocketCommands`): that each names a method that exists, that each takes
 * effect when sent the way the client sends it, and that a spectator's is answered. The protocol-surface area's rows P1,
 * P3, P4 and P5 (in part); what the server refuses is in `CommandRejections`. Every command has an entry in the tables
 * above, so a new one fails to compile until it has a spec or says where its spec is.
 */
describe('Socket commands', function () {
    describe('the command lists', function () {
        // These read the code rather than the wire: `Lobby` runs a command by calling the method of that name, so a renamed
        // method would otherwise silently disable its command. A table of handlers in place of the names would remove the need.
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
            it('answers retransmitGameMessages with the game log it was sent', async function () {
                const { harness } = contextRef;
                const { lobbyId, owner, guest } = await harness.startLiveGameAsync();
                await harness.playThroughSetupAsync(owner, guest);
                const spectator = harness.createClient({ authenticated: true });
                expect((await spectator.spectateGameAsync(lobbyId)).status).toBe(200);
                await spectator.connectAsync({ spectator: true });
                const sent = spectator.receivedEvents('gamestate').flatMap((e) => e.args[0].newMessages);
                expect(sent.length).toBeGreaterThan(0);

                await spectator.retransmitGameMessagesAsync(0, sent.length);

                const responses = spectator.receivedEvents('retransmitResponse');
                expect(responses.length).toBe(1);
                expect(responses[0].args[0]).toEqual({ messages: sent, startIndex: 0, totalCount: sent.length });
            });
        });
    });
});

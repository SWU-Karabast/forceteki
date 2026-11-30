import { RematchMode } from '../../../../server/game/core/Constants';
import { LobbySettingKeys } from '../../../../server/gamenode/Lobby';
import { CommandRejectionReason, GameCommand, LobbyCommand } from '../../../../server/gamenode/SocketCommands';
import { premierBestOfThree } from '../../../helpers/server/MatchConfigs';
import { serverIntegration } from '../../../helpers/server/ServerIntegrationHelper';
import { watchServerLog } from '../../../helpers/server/ServerLog';
import type { ServerTestHarness } from '../../../helpers/server/ServerTestHarness';
import type { TestClient } from '../../../helpers/server/TestClient';

/** The two players of a lobby: `owner` made it, `guest` joined it. */
interface IPlayers {
    owner: TestClient;
    guest: TestClient;
}

/** A command sent with arguments it cannot use, or by a player who may not send it. */
interface IRefusedCommand {

    /** The command and what is wrong with it, as the spec's name says them. */
    sent: string;
    command: LobbyCommand | GameCommand;
    reason: CommandRejectionReason;

    /** The players, in a lobby in the state in which the client sends the command. */
    setUpAsync: (harness: ServerTestHarness) => Promise<IPlayers>;

    /** The player who sends it. Default the owner. */
    sender?: (players: IPlayers) => TestClient;
    sendAsync: (sender: TestClient, players: IPlayers) => Promise<void>;

    /** What a client can see that the command would have changed, read before it is sent and expected unchanged after. */
    read: (players: IPlayers) => unknown;
}

/** A private lobby before its first game, so chat is open to both players. */
async function privateLobbyAsync(harness: ServerTestHarness): Promise<IPlayers> {
    return await harness.createLobbyWithGuestAsync({}, {}, { isPrivate: true });
}

/** A private best-of-three lobby before its first game. */
async function bestOfThreeLobbyAsync(harness: ServerTestHarness): Promise<IPlayers> {
    return await harness.createLobbyWithGuestAsync({}, {}, { isPrivate: true, config: premierBestOfThree });
}

/** A public lobby before its first game. */
async function publicLobbyAsync(harness: ServerTestHarness): Promise<IPlayers> {
    return await harness.createLobbyWithGuestAsync();
}

/** A private best-of-one lobby whose game is running. */
async function runningGameAsync(harness: ServerTestHarness): Promise<IPlayers> {
    return await harness.startLiveGameAsync({}, {}, { isPrivate: true });
}

/** A private best-of-one lobby whose game has just ended, the guest having conceded. */
async function endedGameAsync(harness: ServerTestHarness): Promise<IPlayers> {
    const players = await harness.startLiveGameAsync({}, {}, { isPrivate: true });
    await players.guest.concedeAsync();
    return players;
}

/** This player's own entry in their latest lobby state, which carries their deck. */
function ownEntry(client: TestClient): any {
    return client.lobbyState.users.find((user: { id: string }) => user.id === client.id);
}

const refusedCommands: IRefusedCommand[] = [
    {
        sent: 'setReadyStatus with something other than a boolean',
        command: LobbyCommand.SetReadyStatus,
        reason: CommandRejectionReason.InvalidArguments,
        setUpAsync: privateLobbyAsync,
        sendAsync: (sender) => sender.sendLobbyMessageAsync(LobbyCommand.SetReadyStatus, 'yes'),
        read: ({ owner }) => ownEntry(owner).ready,
    },
    {
        sent: 'sendChatMessage with something other than a string',
        command: LobbyCommand.SendChatMessage,
        reason: CommandRejectionReason.InvalidArguments,
        setUpAsync: privateLobbyAsync,
        sendAsync: (sender) => sender.sendLobbyMessageAsync(LobbyCommand.SendChatMessage, 42),
        read: ({ owner, guest }) => guest.lobbyChatFrom(owner),
    },
    {
        sent: 'typingState with something other than a boolean',
        command: LobbyCommand.TypingState,
        reason: CommandRejectionReason.InvalidArguments,
        setUpAsync: privateLobbyAsync,
        sendAsync: (sender) => sender.sendLobbyMessageAsync(LobbyCommand.TypingState, 'yes'),
        read: ({ guest }) => guest.lobbyState.gameChat.typingState,
    },
    {
        sent: 'updateSetting naming a setting the lobby does not have',
        command: LobbyCommand.UpdateSetting,
        reason: CommandRejectionReason.InvalidArguments,
        setUpAsync: privateLobbyAsync,
        sendAsync: (sender) => sender.sendLobbyMessageAsync(LobbyCommand.UpdateSetting, 'gameFormat', true),
        read: ({ guest }) => guest.lobbyState.settings,
    },
    {
        sent: 'updateSetting with a value of the wrong type',
        command: LobbyCommand.UpdateSetting,
        reason: CommandRejectionReason.InvalidArguments,
        setUpAsync: privateLobbyAsync,
        sendAsync: (sender) => sender.sendLobbyMessageAsync(LobbyCommand.UpdateSetting, LobbySettingKeys.AllowSpectators, 'yes'),
        read: ({ guest }) => guest.lobbyState.settings,
    },
    {
        sent: 'updateSetting from the player who does not own the lobby',
        command: LobbyCommand.UpdateSetting,
        reason: CommandRejectionReason.NotAllowed,
        setUpAsync: privateLobbyAsync,
        sender: ({ guest }) => guest,
        sendAsync: (sender) => sender.updateSettingAsync(LobbySettingKeys.RequestUndo, !sender.lobbyState.settings.requestUndo),
        read: ({ owner }) => owner.lobbyState.settings,
    },
    {
        sent: 'updateSetting turning spectators off in a public lobby',
        command: LobbyCommand.UpdateSetting,
        reason: CommandRejectionReason.NotAllowed,
        setUpAsync: publicLobbyAsync,
        sendAsync: (sender) => sender.updateSettingAsync(LobbySettingKeys.AllowSpectators, false),
        read: ({ guest }) => guest.lobbyState.settings,
    },
    {
        sent: 'updateDeck naming a list other than the deck or the sideboard',
        command: LobbyCommand.UpdateDeck,
        reason: CommandRejectionReason.InvalidArguments,
        setUpAsync: privateLobbyAsync,
        sendAsync: (sender) => sender.sendLobbyMessageAsync(LobbyCommand.UpdateDeck, 'Discard', ownEntry(sender).deck.deck[0].id),
        read: ({ owner }) => ownEntry(owner).deck,
    },
    {
        sent: 'updateDeck naming a card that is not in the deck',
        command: LobbyCommand.UpdateDeck,
        reason: CommandRejectionReason.InvalidArguments,
        setUpAsync: privateLobbyAsync,
        sendAsync: (sender) => sender.updateDeckAsync('Deck', 'not-a-card'),
        read: ({ owner }) => ownEntry(owner).deck,
    },
    {
        sent: 'updateDeck before the second game of a best-of-three set',
        command: LobbyCommand.UpdateDeck,
        reason: CommandRejectionReason.NotAllowed,
        setUpAsync: bestOfThreeLobbyAsync,
        sendAsync: (sender) => sender.updateDeckAsync('Deck', ownEntry(sender).deck.deck[0].id),
        read: ({ owner }) => ownEntry(owner).deck,
    },
    {
        sent: 'requestRematch with a mode that does not exist',
        command: LobbyCommand.RequestRematch,
        reason: CommandRejectionReason.InvalidArguments,
        setUpAsync: endedGameAsync,
        sendAsync: (sender) => sender.sendLobbyMessageAsync(LobbyCommand.RequestRematch, 'bestOfFive'),
        read: ({ guest }) => guest.lobbyState.rematchRequest,
    },
    {
        sent: 'requestRematch for a new best-of-three set after a best-of-one game',
        command: LobbyCommand.RequestRematch,
        reason: CommandRejectionReason.NotAllowed,
        setUpAsync: endedGameAsync,
        sendAsync: (sender) => sender.requestRematchAsync(RematchMode.NewBo3),
        read: ({ guest }) => guest.lobbyState.rematchRequest,
    },
    {
        sent: 'submitReport naming a kind of report that does not exist',
        command: LobbyCommand.SubmitReport,
        reason: CommandRejectionReason.InvalidArguments,
        setUpAsync: privateLobbyAsync,
        sendAsync: (sender) => sender.sendLobbyMessageAsync(LobbyCommand.SubmitReport, 'praise', 'a lovely game'),
        read: ({ owner }) => [...owner.receivedEvents('bugReportResult'), ...owner.receivedEvents('playerReportResult')],
    },
    {
        sent: 'retransmitGameMessages with indices that are not whole numbers',
        command: LobbyCommand.RetransmitGameMessages,
        reason: CommandRejectionReason.InvalidArguments,
        setUpAsync: runningGameAsync,
        sendAsync: (sender) => sender.sendLobbyMessageAsync(LobbyCommand.RetransmitGameMessages, 'first', 'last'),
        read: ({ owner }) => owner.receivedEvents('retransmitResponse'),
    },
    {
        sent: 'reportScreenResolution with something other than two positive whole numbers',
        command: LobbyCommand.ReportScreenResolution,
        reason: CommandRejectionReason.InvalidArguments,
        setUpAsync: runningGameAsync,
        sendAsync: (sender) => sender.sendLobbyMessageAsync(LobbyCommand.ReportScreenResolution, { width: -1, height: 'tall' }),
        // the command only writes a log line, so nothing a client can see could change
        read: () => undefined,
    },
    {
        sent: 'chat with something other than a string',
        command: GameCommand.Chat,
        reason: CommandRejectionReason.InvalidArguments,
        setUpAsync: runningGameAsync,
        sendAsync: (sender) => sender.sendGameMessageAsync(GameCommand.Chat, { text: 'hello' }),
        read: ({ owner, guest }) => guest.gameChatFrom(owner),
    },
];

/**
 * Commands sent with arguments they cannot use, or by a player who may not send them (the protocol-surface area's row P7):
 * each changes nothing, the sender is sent the `commandRejected` event naming the command and why, and the server logs it
 * as a warning, never as an error. The engine's own checks on a prompt's arguments are not this area's, and
 * `toggleOptionSetting` is held (V-40).
 */
describe('Command arguments', function () {
    serverIntegration(function (contextRef) {
        describe('a command the server cannot use', function () {
            for (const refused of refusedCommands) {
                it(`is refused, changing nothing: ${refused.sent}`, async function () {
                    const players = await refused.setUpAsync(contextRef.harness);
                    const sender = refused.sender?.(players) ?? players.owner;
                    const other = sender === players.owner ? players.guest : players.owner;
                    const before = refused.read(players);
                    const log = watchServerLog();

                    await refused.sendAsync(sender, players);
                    // a change of the other player's own, which sends everyone the lobby state again, so that what is
                    // read next is the server's state rather than the last state it happened to send
                    await other.setReadyStatusAsync(!ownEntry(other).ready);

                    expect(sender.rejections).toEqual([{ command: refused.command, reason: refused.reason }]);
                    expect(other.rejections).toEqual([]);
                    expect(log.errors).not.toHaveBeenCalled();
                    expect(log.warnings).toHaveBeenCalledWith(jasmine.stringContaining(`refused command '${refused.command}' (${refused.reason})`), jasmine.anything());
                    expect(refused.read(players)).toEqual(before);
                });
            }
        });
    });
});

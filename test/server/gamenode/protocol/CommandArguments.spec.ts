import { RematchMode } from '../../../../server/game/core/Constants';
import { LobbySettingKeys } from '../../../../server/gamenode/Lobby';
import { LobbyCommand } from '../../../../server/gamenode/SocketCommands';
import { serverIntegration } from '../../../helpers/server/ServerIntegrationHelper';
import type { ServerTestHarness } from '../../../helpers/server/ServerTestHarness';
import type { TestClient } from '../../../helpers/server/TestClient';

/** The two players of a lobby: `sender` sends the command, `other` is the other player. */
interface IPlayers {
    sender: TestClient;
    other: TestClient;
}

/** A lobby command sent with arguments it cannot use, or by a player who may not send it. */
interface IRefusedCommand {

    /** The command and what is wrong with it, as the spec's name says them. */
    sent: string;

    /** The players, in a lobby in the state in which the client sends the command. `sender` owns the lobby. */
    setUpAsync: (harness: ServerTestHarness) => Promise<IPlayers>;

    /** What it reads before the command and expects unchanged after it, from the sender's lobby state. */
    read: (players: IPlayers) => unknown;
    sendAsync: (players: IPlayers) => Promise<void>;
}

/** A private lobby before its first game, so chat is open to both players. */
async function openLobbyAsync(harness: ServerTestHarness): Promise<IPlayers> {
    const { owner, guest } = await harness.createLobbyWithGuestAsync({}, {}, { isPrivate: true });
    return { sender: owner, other: guest };
}

/** A private best-of-one lobby whose game has just ended, the other player having conceded. */
async function endedGameAsync(harness: ServerTestHarness): Promise<IPlayers> {
    const { owner, guest } = await harness.startLiveGameAsync({}, {}, { isPrivate: true });
    await guest.concedeAsync();
    return { sender: owner, other: guest };
}

/** The sender's own entry in their latest lobby state, which carries their deck. */
function ownEntry(client: TestClient): any {
    return client.lobbyState.users.find((user: { id: string }) => user.id === client.id);
}

const refusedCommands: IRefusedCommand[] = [
    {
        sent: 'setReadyStatus with something other than a boolean',
        setUpAsync: openLobbyAsync,
        read: ({ sender }) => ownEntry(sender).ready,
        sendAsync: ({ sender }) => sender.sendLobbyMessageAsync(LobbyCommand.SetReadyStatus, 'yes'),
    },
    {
        sent: 'sendChatMessage with something other than a string',
        setUpAsync: openLobbyAsync,
        read: ({ sender, other }) => other.lobbyChatFrom(sender),
        sendAsync: ({ sender }) => sender.sendLobbyMessageAsync(LobbyCommand.SendChatMessage, 42),
    },
    {
        sent: 'updateSetting naming a setting the lobby does not have',
        setUpAsync: openLobbyAsync,
        read: ({ sender }) => sender.lobbyState.settings,
        sendAsync: ({ sender }) => sender.sendLobbyMessageAsync(LobbyCommand.UpdateSetting, 'gameFormat', true),
    },
    {
        sent: 'updateSetting with a value of the wrong type',
        setUpAsync: openLobbyAsync,
        read: ({ sender }) => sender.lobbyState.settings,
        sendAsync: ({ sender }) => sender.sendLobbyMessageAsync(LobbyCommand.UpdateSetting, LobbySettingKeys.AllowSpectators, 'yes'),
    },
    {
        sent: 'updateSetting from the player who does not own the lobby',
        setUpAsync: openLobbyAsync,
        read: ({ sender }) => sender.lobbyState.settings,
        sendAsync: ({ sender, other }) => other.updateSettingAsync(LobbySettingKeys.RequestUndo, !sender.lobbyState.settings.requestUndo),
    },
    {
        sent: 'updateDeck naming a list other than the deck or the sideboard',
        setUpAsync: openLobbyAsync,
        read: ({ sender }) => ownEntry(sender).deck,
        sendAsync: ({ sender }) => sender.sendLobbyMessageAsync(LobbyCommand.UpdateDeck, 'Discard', ownEntry(sender).deck.deck[0].id),
    },
    {
        sent: 'updateDeck naming a card that is not in the deck',
        setUpAsync: openLobbyAsync,
        read: ({ sender }) => ownEntry(sender).deck,
        sendAsync: ({ sender }) => sender.updateDeckAsync('Deck', 'not-a-card'),
    },
    {
        sent: 'requestRematch with a mode that does not exist',
        setUpAsync: endedGameAsync,
        read: ({ sender }) => sender.lobbyState.rematchRequest,
        sendAsync: ({ sender }) => sender.sendLobbyMessageAsync(LobbyCommand.RequestRematch, 'bestOfFive'),
    },
    {
        sent: 'requestRematch for a new best-of-three set after a best-of-one game',
        setUpAsync: endedGameAsync,
        read: ({ sender }) => sender.lobbyState.rematchRequest,
        sendAsync: ({ sender }) => sender.requestRematchAsync(RematchMode.NewBo3),
    },
];

/**
 * Lobby commands sent with arguments they cannot use, or by a player who may not send them: each changes nothing (the
 * protocol-surface area's row P7). The commands check their arguments with `Contract`, so a refused one throws before it
 * changes anything, and the lobby sends no lobby state for it.
 *
 * TODO (the protocol-surface area's step d, decision 2): the sender is sent the rejection event, and the refusal is logged
 * as a warning rather than an error; add both to each spec here. The engine's own checks on a prompt's arguments are not
 * this area's, and `toggleOptionSetting` is held (V-40).
 */
describe('Command arguments', function () {
    serverIntegration(function (contextRef) {
        describe('a lobby command the server cannot use', function () {
            for (const refused of refusedCommands) {
                it(`changes nothing: ${refused.sent}`, async function () {
                    const players = await refused.setUpAsync(contextRef.harness);
                    const before = refused.read(players);

                    await refused.sendAsync(players);
                    // a change of the other player's own, which sends everyone the lobby state again, so that what is
                    // read next is the server's state rather than the last state it happened to send
                    await players.other.setReadyStatusAsync(!ownEntry(players.other).ready);

                    expect(refused.read(players)).toEqual(before);
                });
            }

            it('changes nothing: submitReport naming a kind of report that does not exist', async function () {
                const { sender } = await openLobbyAsync(contextRef.harness);

                await sender.sendLobbyMessageAsync(LobbyCommand.SubmitReport, 'praise', 'a lovely game');

                expect(sender.receivedEvents('bugReportResult')).toEqual([]);
                expect(sender.receivedEvents('playerReportResult')).toEqual([]);
            });
        });
    });
});

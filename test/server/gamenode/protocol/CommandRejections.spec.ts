import { PhaseName, PlayerOptionSetting, RematchMode, SnapshotType } from '../../../../server/game/core/Constants';
import { SnapshotManager } from '../../../../server/game/core/snapshot/SnapshotManager';
import { Lobby } from '../../../../server/gamenode/Lobby';
import type { ICommandRejection } from '../../../../server/gamenode/SocketCommands';
import {
    CommandRejectionReason,
    GameCommand,
    LobbyCommand,
    LobbySettingKeys,
    maxChatMessageLength,
    spectatorCommands
} from '../../../../server/gamenode/SocketCommands';
import { DecklistSection } from '../../../../server/utils/deck/DeckInterfaces';
import { moveOnAsync, startNextGameAsync, startPrivateSetAsync } from '../../../helpers/server/BestOfThreeSteps';
import { fauxSunsBestOfOne, premierBestOfThree } from '../../../helpers/server/MatchConfigs';
import { serverIntegration } from '../../../helpers/server/ServerIntegrationHelper';
import type { IServerLogWatch } from '../../../helpers/server/ServerLog';
import { watchServerLog } from '../../../helpers/server/ServerLog';
import type { ILobbyWithGuest, ServerTestHarness } from '../../../helpers/server/ServerTestHarness';
import type { TestClient } from '../../../helpers/server/TestClient';

/**
 * Expects the server to have refused exactly these of the sender's commands, in any order: the sender is sent the
 * `commandRejected` event for each, and each is logged as a warning, never as an error (a client's mistake is not the
 * server's).
 */
function expectRefused(sender: TestClient, log: IServerLogWatch, expected: ICommandRejection[]): void {
    expect(sender.rejections).toEqual(jasmine.arrayWithExactContents(expected));
    expect(log.errors).not.toHaveBeenCalled();
    for (const { command, reason } of expected) {
        expect(log.warnings).toHaveBeenCalledWith(jasmine.stringContaining(`refused command '${command}' (${reason})`), jasmine.anything());
    }
}

/** The number of events each client has received so far. */
function eventCounts(clients: TestClient[]): number[] {
    return clients.map((client) => client.receivedEvents().length);
}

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
    sendAsync: (sender: TestClient) => Promise<void>;

    /** What a client can see that the command would have changed, read before it is sent and expected unchanged after. */
    read: (players: IPlayers) => unknown;
}

/** A private lobby before its first game, so chat is open to both players. The guest has no deck yet. */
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

/** A private lobby before its first game, both players with a deck, and only the owner ready. */
async function decksChosenAsync(harness: ServerTestHarness): Promise<IPlayers> {
    const players = await harness.createLobbyWithGuestAsync({}, {}, { isPrivate: true });
    expect((await players.guest.changeDeckAsync(players.owner.lobbyId, harness.decklists.validDecklist())).status).toBe(200);
    await players.owner.setReadyStatusAsync(true);
    return players;
}

/** A private lobby before its first game, where the owner has moved a card out of their deck, too small now to start a game. */
async function deckTooSmallAsync(harness: ServerTestHarness): Promise<IPlayers> {
    const players = await privateLobbyAsync(harness);
    await players.owner.updateDeckAsync(DecklistSection.Deck, players.owner.ownLobbyEntry.deck.deck[0].id);
    return players;
}

/** A quick lobby whose players the queue has just matched, counting down to its first game. The first matched is `owner`. */
async function matchedLobbyAsync(harness: ServerTestHarness): Promise<IPlayers> {
    const { first, second } = await harness.matchQuickLobbyAsync();
    return { owner: first, guest: second };
}

/** {@link decksChosenAsync}, with the guest ready too, so that the owner could start the game. */
async function bothReadyAsync(harness: ServerTestHarness): Promise<IPlayers> {
    const players = await decksChosenAsync(harness);
    await players.guest.setReadyStatusAsync(true);
    return players;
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

/** {@link endedGameAsync}, for a game of 1v1 Twin Suns (Faux Suns), which is not played as a best-of-three set. */
async function endedFauxSunsGameAsync(harness: ServerTestHarness): Promise<IPlayers> {
    const players = await harness.startLiveGameAsync({}, {}, {
        isPrivate: true,
        config: fauxSunsBestOfOne,
        deck: harness.decklists.validDecklist(fauxSunsBestOfOne),
        guestDeck: harness.decklists.validDecklist(fauxSunsBestOfOne),
    });
    await players.guest.concedeAsync();
    return players;
}

/** A private best-of-three set that the guest conceded during its first game. */
async function concededSetAsync(harness: ServerTestHarness): Promise<IPlayers> {
    const players = await harness.startLiveGameAsync({}, {}, { isPrivate: true, config: premierBestOfThree });
    await players.guest.concedeBo3Async();
    return players;
}

/** A private best-of-three set whose first game the guest conceded, the set going on. */
async function endedSetGameAsync(harness: ServerTestHarness): Promise<ILobbyWithGuest> {
    const players = await startPrivateSetAsync(harness);
    await players.guest.concedeAsync();
    return players;
}

/** {@link endedSetGameAsync}, after which the owner has confirmed going on to the set's next game. */
async function nextGameConfirmedAsync(harness: ServerTestHarness): Promise<ILobbyWithGuest> {
    const players = await endedSetGameAsync(harness);
    await players.owner.proceedToNextBo3GameAsync();
    return players;
}

/** {@link endedSetGameAsync}, both players having gone on to the lobby before the set's second game, neither ready. */
async function setBetweenGamesAsync(harness: ServerTestHarness): Promise<ILobbyWithGuest> {
    const players = await endedSetGameAsync(harness);
    await moveOnAsync(players);
    return players;
}

/** {@link setBetweenGamesAsync}, both players having readied, which started the set's second game. */
async function setSecondGameAsync(harness: ServerTestHarness): Promise<ILobbyWithGuest> {
    const players = await setBetweenGamesAsync(harness);
    await startNextGameAsync(players);
    return players;
}

/** {@link setBetweenGamesAsync}, after which the guest conceded the set. */
async function setConcededBetweenGamesAsync(harness: ServerTestHarness): Promise<ILobbyWithGuest> {
    const players = await setBetweenGamesAsync(harness);
    await players.guest.concedeBo3Async();
    return players;
}

/** A private best-of-three set that the owner won two games to none, the guest having conceded both games. */
async function wonSetAsync(harness: ServerTestHarness): Promise<ILobbyWithGuest> {
    const players = await setSecondGameAsync(harness);
    await players.guest.concedeAsync();
    return players;
}

/** A public best-of-one lobby whose game has just ended, the guest having conceded. Both players are anonymous. */
async function endedPublicGameAsync(harness: ServerTestHarness): Promise<IPlayers> {
    const players = await harness.startLiveGameAsync();
    await players.guest.concedeAsync();
    return players;
}

/** A quick match whose game has just ended, the second player matched having conceded. The first matched is `owner`. */
async function endedQuickGameAsync(harness: ServerTestHarness): Promise<IPlayers> {
    const { first, second } = await harness.startQuickGameAsync();
    await second.concedeAsync();
    return { owner: first, guest: second };
}

/** {@link endedGameAsync}, after which the owner has asked for a rematch of this kind. */
function rematchAskedForAsync(mode: RematchMode): (harness: ServerTestHarness) => Promise<IPlayers> {
    return async (harness) => {
        const players = await endedGameAsync(harness);
        await players.owner.requestRematchAsync(mode);
        return players;
    };
}

/** {@link endedGameAsync}, after which the guest accepted the rematch the owner asked for: the lobby before its next game. */
async function rematchAcceptedAsync(harness: ServerTestHarness): Promise<IPlayers> {
    const players = await rematchAskedForAsync(RematchMode.Regular)(harness);
    await players.guest.rematchAsync();
    return players;
}

/** `rollbackToSnapshot`, during a game, with `settings` the game cannot use; the opponent is sent nothing. */
function unusableRollback(sent: string, settings: (sender: TestClient) => unknown): IRefusedCommand {
    return {
        sent: `rollbackToSnapshot ${sent}`,
        command: GameCommand.RollbackToSnapshot,
        reason: CommandRejectionReason.InvalidArguments,
        setUpAsync: runningGameAsync,
        sendAsync: (sender) => sender.sendGameMessageAsync(GameCommand.RollbackToSnapshot, settings(sender)),
        read: ({ guest }) => guest.receivedEvents().length,
    };
}

/**
 * The set-ups before any game. A refused lobby command sends no lobby state, so in these the other player then makes a
 * change of their own (their ready status), which sends everyone the lobby state again: what a spec reads next is then
 * the server's state, not the last one it happened to send. During or after a game the specs read what they are sent.
 */
const beforeAnyGame = new Set([
    privateLobbyAsync,
    bestOfThreeLobbyAsync,
    publicLobbyAsync,
    decksChosenAsync,
    bothReadyAsync,
    deckTooSmallAsync,
    matchedLobbyAsync,
]);

const refusedCommands: IRefusedCommand[] = [
    {
        sent: 'setReadyStatus with something other than a boolean',
        command: LobbyCommand.SetReadyStatus,
        reason: CommandRejectionReason.InvalidArguments,
        setUpAsync: privateLobbyAsync,
        sendAsync: (sender) => sender.sendLobbyMessageAsync(LobbyCommand.SetReadyStatus, 'yes'),
        read: ({ owner }) => owner.ownLobbyEntry.ready,
    },
    {
        sent: 'setReadyStatus with a deck too small to start a game',
        command: LobbyCommand.SetReadyStatus,
        reason: CommandRejectionReason.NotAllowed,
        setUpAsync: deckTooSmallAsync,
        sendAsync: (sender) => sender.setReadyStatusAsync(true),
        read: ({ owner }) => owner.ownLobbyEntry.ready,
    },
    {
        sent: 'setReadyStatus while a game is being played',
        command: LobbyCommand.SetReadyStatus,
        reason: CommandRejectionReason.NotAllowed,
        setUpAsync: setSecondGameAsync,
        sendAsync: (sender) => sender.setReadyStatusAsync(true),
        read: ({ guest }) => [guest.gameState.id, guest.readyStatuses],
    },
    {
        sent: 'setReadyStatus after a game, before the players have gone on',
        command: LobbyCommand.SetReadyStatus,
        reason: CommandRejectionReason.NotAllowed,
        setUpAsync: endedSetGameAsync,
        sendAsync: (sender) => sender.setReadyStatusAsync(true),
        read: ({ guest }) => [guest.gameState.id, guest.readyStatuses],
    },
    {
        sent: 'setReadyStatus between games once the set has ended',
        command: LobbyCommand.SetReadyStatus,
        reason: CommandRejectionReason.NotAllowed,
        setUpAsync: setConcededBetweenGamesAsync,
        sendAsync: (sender) => sender.setReadyStatusAsync(true),
        read: ({ guest }) => [guest.lobbyState.gameOngoing, guest.readyStatuses],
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
        sent: `sendChatMessage longer than ${maxChatMessageLength} characters`,
        command: LobbyCommand.SendChatMessage,
        reason: CommandRejectionReason.InvalidArguments,
        setUpAsync: privateLobbyAsync,
        sendAsync: (sender) => sender.sendChatMessageAsync('a'.repeat(maxChatMessageLength + 1)),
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
        sent: 'updateSetting while a game is in progress',
        command: LobbyCommand.UpdateSetting,
        reason: CommandRejectionReason.NotAllowed,
        setUpAsync: runningGameAsync,
        sendAsync: (sender) => sender.updateSettingAsync(LobbySettingKeys.AllowSpectators, !sender.lobbyState.settings.allowSpectators),
        read: ({ guest }) => guest.lobbyState.settings,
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
        sendAsync: (sender) => sender.sendLobbyMessageAsync(LobbyCommand.UpdateDeck, 'Discard', sender.ownLobbyEntry.deck.deck[0].id),
        read: ({ owner }) => owner.ownLobbyEntry.deck,
    },
    {
        sent: 'updateDeck naming a card that is not in the deck',
        command: LobbyCommand.UpdateDeck,
        reason: CommandRejectionReason.InvalidArguments,
        setUpAsync: privateLobbyAsync,
        sendAsync: (sender) => sender.updateDeckAsync(DecklistSection.Deck, 'not-a-card'),
        read: ({ owner }) => owner.ownLobbyEntry.deck,
    },
    {
        sent: 'updateDeck from a player who has no deck yet',
        command: LobbyCommand.UpdateDeck,
        reason: CommandRejectionReason.NotAllowed,
        setUpAsync: privateLobbyAsync,
        sender: ({ guest }) => guest,
        sendAsync: (sender) => sender.updateDeckAsync(DecklistSection.Deck, 'SOR_005'),
        read: ({ guest }) => guest.ownLobbyEntry.deck,
    },
    {
        sent: 'updateDeck in a matched lobby before its first game',
        command: LobbyCommand.UpdateDeck,
        reason: CommandRejectionReason.NotAllowed,
        setUpAsync: matchedLobbyAsync,
        sendAsync: (sender) => sender.updateDeckAsync(DecklistSection.Deck, sender.ownLobbyEntry.deck.deck[0].id),
        read: ({ owner }) => owner.ownLobbyEntry.deck,
    },
    {
        sent: 'updateDeck from a player who is ready',
        command: LobbyCommand.UpdateDeck,
        reason: CommandRejectionReason.NotAllowed,
        setUpAsync: decksChosenAsync,
        sendAsync: (sender) => sender.updateDeckAsync(DecklistSection.Deck, sender.ownLobbyEntry.deck.deck[0].id),
        read: ({ owner }) => owner.ownLobbyEntry.deck,
    },
    {
        sent: 'updateDeck before the second game of a best-of-three set',
        command: LobbyCommand.UpdateDeck,
        reason: CommandRejectionReason.NotAllowed,
        setUpAsync: bestOfThreeLobbyAsync,
        sendAsync: (sender) => sender.updateDeckAsync(DecklistSection.Deck, sender.ownLobbyEntry.deck.deck[0].id),
        read: ({ owner }) => owner.ownLobbyEntry.deck,
    },
    {
        sent: 'concedeBo3 in best of one',
        command: LobbyCommand.ConcedeBo3,
        reason: CommandRejectionReason.NotAllowed,
        setUpAsync: runningGameAsync,
        sendAsync: (sender) => sender.concedeBo3Async(),
        read: ({ guest }) => [guest.gameState.winners, guest.gameChatLines],
    },
    {
        sent: 'concedeBo3 before the first game of a best-of-three set',
        command: LobbyCommand.ConcedeBo3,
        reason: CommandRejectionReason.NotAllowed,
        setUpAsync: bestOfThreeLobbyAsync,
        sendAsync: (sender) => sender.concedeBo3Async(),
        read: ({ guest }) => guest.lobbyState.winHistory,
    },
    {
        sent: 'proceedToNextBo3Game in best of one',
        command: LobbyCommand.ProceedToNextBo3Game,
        reason: CommandRejectionReason.NotAllowed,
        setUpAsync: endedGameAsync,
        sendAsync: (sender) => sender.proceedToNextBo3GameAsync(),
        read: ({ guest }) => [guest.lobbyChatLines, guest.gameChatLines],
    },
    {
        sent: 'proceedToNextBo3Game before the first game of a best-of-three set',
        command: LobbyCommand.ProceedToNextBo3Game,
        reason: CommandRejectionReason.NotAllowed,
        setUpAsync: bestOfThreeLobbyAsync,
        sendAsync: (sender) => sender.proceedToNextBo3GameAsync(),
        read: ({ owner }) => owner.lobbyState.hasConfirmedNextGame,
    },
    {
        sent: 'proceedToNextBo3Game while a game of the set is being played',
        command: LobbyCommand.ProceedToNextBo3Game,
        reason: CommandRejectionReason.NotAllowed,
        setUpAsync: startPrivateSetAsync,
        sendAsync: (sender) => sender.proceedToNextBo3GameAsync(),
        read: ({ owner, guest }) => [owner.lobbyState.hasConfirmedNextGame, guest.gameChatLines],
    },
    {
        sent: 'proceedToNextBo3Game from a player who has already confirmed',
        command: LobbyCommand.ProceedToNextBo3Game,
        reason: CommandRejectionReason.NotAllowed,
        setUpAsync: nextGameConfirmedAsync,
        sendAsync: (sender) => sender.proceedToNextBo3GameAsync(),
        read: ({ guest }) => [guest.lobbyState.winHistory, guest.gameChatLines, guest.lobbyChatLines],
    },
    {
        sent: 'proceedToNextBo3Game once a player has won the set',
        command: LobbyCommand.ProceedToNextBo3Game,
        reason: CommandRejectionReason.NotAllowed,
        setUpAsync: wonSetAsync,
        sender: ({ guest }) => guest,
        sendAsync: (sender) => sender.proceedToNextBo3GameAsync(),
        read: ({ owner, guest }) => [guest.lobbyState.hasConfirmedNextGame, owner.gameChatLines],
    },
    {
        sent: 'proceedToNextBo3Game once the set has been conceded',
        command: LobbyCommand.ProceedToNextBo3Game,
        reason: CommandRejectionReason.NotAllowed,
        setUpAsync: concededSetAsync,
        sendAsync: (sender) => sender.proceedToNextBo3GameAsync(),
        read: ({ owner, guest }) => [owner.lobbyState.hasConfirmedNextGame, guest.gameChatLines],
    },
    {
        sent: 'concedeBo3 once the set has ended',
        command: LobbyCommand.ConcedeBo3,
        reason: CommandRejectionReason.NotAllowed,
        setUpAsync: concededSetAsync,
        sendAsync: (sender) => sender.concedeBo3Async(),
        read: ({ guest }) => [guest.lobbyState.winHistory, guest.gameChatLines],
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
    ...[RematchMode.Regular, RematchMode.Reset, RematchMode.Bo1ConvertToBo3].map((mode): IRefusedCommand => ({
        sent: `requestRematch for a rematch other than a new set after a best-of-three set (${mode})`,
        command: LobbyCommand.RequestRematch,
        reason: CommandRejectionReason.NotAllowed,
        setUpAsync: concededSetAsync,
        sendAsync: (sender) => sender.requestRematchAsync(mode),
        read: ({ guest }) => guest.lobbyState.rematchRequest,
    })),
    {
        sent: 'requestRematch before the lobby\'s first game',
        command: LobbyCommand.RequestRematch,
        reason: CommandRejectionReason.NotAllowed,
        setUpAsync: privateLobbyAsync,
        sendAsync: (sender) => sender.requestRematchAsync(RematchMode.Bo1ConvertToBo3),
        read: ({ guest }) => guest.lobbyState.rematchRequest,
    },
    {
        sent: 'requestRematch once a rematch has been accepted, before the game it starts',
        command: LobbyCommand.RequestRematch,
        reason: CommandRejectionReason.NotAllowed,
        setUpAsync: rematchAcceptedAsync,
        sendAsync: (sender) => sender.requestRematchAsync(RematchMode.Bo1ConvertToBo3),
        read: ({ guest }) => [guest.lobbyState.rematchRequest, guest.lobbyChatLines],
    },
    {
        sent: 'requestRematch while a rematch asked for is open',
        command: LobbyCommand.RequestRematch,
        reason: CommandRejectionReason.NotAllowed,
        setUpAsync: rematchAskedForAsync(RematchMode.Regular),
        sender: ({ guest }) => guest,
        sendAsync: (sender) => sender.requestRematchAsync(RematchMode.Reset),
        read: ({ owner }) => [owner.lobbyState.rematchRequest, owner.gameChatLines],
    },
    {
        sent: 'requestRematch for a quick rematch after a quick match',
        command: LobbyCommand.RequestRematch,
        reason: CommandRejectionReason.NotAllowed,
        setUpAsync: endedQuickGameAsync,
        sendAsync: (sender) => sender.requestRematchAsync(RematchMode.Reset),
        read: ({ guest }) => [guest.lobbyState.rematchRequest, guest.gameChatLines],
    },
    ...[
        { after: 'a public lobby\'s game', setUpAsync: endedPublicGameAsync },
        { after: 'a quick match', setUpAsync: endedQuickGameAsync },
    ].map(({ after, setUpAsync }): IRefusedCommand => ({
        sent: `requestRematch converting to best of three after ${after}, between two anonymous players`,
        command: LobbyCommand.RequestRematch,
        reason: CommandRejectionReason.NotAllowed,
        setUpAsync,
        sendAsync: (sender) => sender.requestRematchAsync(RematchMode.Bo1ConvertToBo3),
        read: ({ guest }) => [guest.lobbyState.rematchRequest, guest.gameChatLines],
    })),
    {
        sent: 'requestRematch converting to best of three after a game of a format not played as a set',
        command: LobbyCommand.RequestRematch,
        reason: CommandRejectionReason.NotAllowed,
        setUpAsync: endedFauxSunsGameAsync,
        sendAsync: (sender) => sender.requestRematchAsync(RematchMode.Bo1ConvertToBo3),
        read: ({ guest }) => [guest.lobbyState.rematchRequest, guest.gameChatLines],
    },
    {
        sent: 'requestRematch for a new set while the set goes on',
        command: LobbyCommand.RequestRematch,
        reason: CommandRejectionReason.NotAllowed,
        setUpAsync: setBetweenGamesAsync,
        sendAsync: (sender) => sender.requestRematchAsync(RematchMode.NewBo3),
        read: ({ guest }) => [guest.lobbyState.rematchRequest, guest.lobbyChatLines],
    },
    {
        sent: 'requestRematch while a game is being played',
        command: LobbyCommand.RequestRematch,
        reason: CommandRejectionReason.NotAllowed,
        setUpAsync: runningGameAsync,
        sendAsync: (sender) => sender.requestRematchAsync(RematchMode.Regular),
        read: ({ guest }) => guest.lobbyState.rematchRequest,
    },
    {
        sent: 'rematch while a game is being played',
        command: LobbyCommand.Rematch,
        reason: CommandRejectionReason.NotAllowed,
        setUpAsync: runningGameAsync,
        sendAsync: (sender) => sender.rematchAsync(),
        read: ({ guest }) => guest.lobbyState.gameOngoing,
    },
    {
        sent: 'rematch after a game, when no rematch has been asked for',
        command: LobbyCommand.Rematch,
        reason: CommandRejectionReason.NotAllowed,
        setUpAsync: endedGameAsync,
        sendAsync: (sender) => sender.rematchAsync(),
        read: ({ guest }) => guest.lobbyState.gameOngoing,
    },
    {
        sent: 'rematch from the player who asked for the rematch',
        command: LobbyCommand.Rematch,
        reason: CommandRejectionReason.NotAllowed,
        setUpAsync: rematchAskedForAsync(RematchMode.Regular),
        sendAsync: (sender) => sender.rematchAsync(),
        read: ({ guest }) => [guest.lobbyState.rematchRequest, guest.lobbyState.gameOngoing],
    },
    {
        sent: 'startGameAsync from the player who does not own the lobby',
        command: LobbyCommand.StartGameAsync,
        reason: CommandRejectionReason.NotAllowed,
        setUpAsync: bothReadyAsync,
        sender: ({ guest }) => guest,
        sendAsync: (sender) => sender.startGameAsync(),
        read: ({ owner }) => owner.lobbyState.gameOngoing,
    },
    {
        sent: 'startGameAsync before both players are ready',
        command: LobbyCommand.StartGameAsync,
        reason: CommandRejectionReason.NotAllowed,
        setUpAsync: decksChosenAsync,
        sendAsync: (sender) => sender.startGameAsync(),
        read: ({ guest }) => guest.lobbyState.gameOngoing,
    },
    {
        sent: 'startGameAsync while a game is being played',
        command: LobbyCommand.StartGameAsync,
        reason: CommandRejectionReason.NotAllowed,
        setUpAsync: runningGameAsync,
        sendAsync: (sender) => sender.startGameAsync(),
        read: ({ guest }) => guest.gameState.id,
    },
    {
        sent: 'startGameAsync after a game, when no rematch has been asked for',
        command: LobbyCommand.StartGameAsync,
        reason: CommandRejectionReason.NotAllowed,
        setUpAsync: endedGameAsync,
        sendAsync: (sender) => sender.startGameAsync(),
        read: ({ guest }) => guest.gameState.id,
    },
    {
        sent: 'startGameAsync after a game, when the rematch asked for is not a quick rematch',
        command: LobbyCommand.StartGameAsync,
        reason: CommandRejectionReason.NotAllowed,
        setUpAsync: rematchAskedForAsync(RematchMode.Regular),
        sender: ({ guest }) => guest,
        sendAsync: (sender) => sender.startGameAsync(),
        read: ({ owner }) => [owner.gameState.id, owner.lobbyState.rematchRequest],
    },
    {
        sent: 'startGameAsync from the player who asked for a quick rematch',
        command: LobbyCommand.StartGameAsync,
        reason: CommandRejectionReason.NotAllowed,
        setUpAsync: rematchAskedForAsync(RematchMode.Reset),
        sendAsync: (sender) => sender.startGameAsync(),
        read: ({ guest }) => [guest.gameState.id, guest.lobbyState.rematchRequest],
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
    unusableRollback('with settings that are not an object', () => SnapshotType.Quick),
    unusableRollback('naming a snapshot type that does not exist', (sender) => ({ type: 'turn', playerId: sender.id })),
    unusableRollback('for a quick undo naming no player', () => ({ type: SnapshotType.Quick })),
    unusableRollback('naming a phase that does not exist', () => ({ type: SnapshotType.Phase, phaseName: 'combat' })),
    unusableRollback(
        'further back than the game keeps',
        () => ({ type: SnapshotType.Phase, phaseName: PhaseName.Action, phaseOffset: -SnapshotManager.SnapshotLimits.get(SnapshotType.Phase) })
    ),
    unusableRollback('with an offset that is not a whole number', () => ({ type: SnapshotType.Phase, phaseName: PhaseName.Action, phaseOffset: -0.5 })),
    unusableRollback('with an offset ahead of the present', () => ({ type: SnapshotType.Phase, phaseName: PhaseName.Action, phaseOffset: 1 })),
    {
        sent: 'toggleOptionSetting naming an option the game does not have',
        command: GameCommand.ToggleOptionSetting,
        reason: CommandRejectionReason.InvalidArguments,
        setUpAsync: runningGameAsync,
        sendAsync: (sender) => sender.sendGameMessageAsync(GameCommand.ToggleOptionSetting, 'sortHandByName', true),
        read: ({ guest }) => guest.receivedEvents().length,
    },
    {
        sent: 'toggleOptionSetting with a value that is not a boolean',
        command: GameCommand.ToggleOptionSetting,
        reason: CommandRejectionReason.InvalidArguments,
        setUpAsync: runningGameAsync,
        sendAsync: (sender) => sender.sendGameMessageAsync(GameCommand.ToggleOptionSetting, PlayerOptionSetting.AutoSingleTarget, 'yes'),
        read: ({ guest }) => guest.receivedEvents().length,
    },
    {
        sent: `chat longer than ${maxChatMessageLength} characters`,
        command: GameCommand.Chat,
        reason: CommandRejectionReason.InvalidArguments,
        setUpAsync: runningGameAsync,
        sendAsync: (sender) => sender.sendGameChatAsync('a'.repeat(maxChatMessageLength + 1)),
        read: ({ owner, guest }) => guest.gameChatFrom(owner),
    },
];

/** Every lobby command as a player's client sends it, so that one sent from a spectator would take effect if let through. */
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
    [LobbyCommand.UpdateDeck]: (client) => client.updateDeckAsync(DecklistSection.Deck, 'SOR_005'),
    [LobbyCommand.UpdateSetting]: (client) => client.updateSettingAsync(LobbySettingKeys.AllowSpectators, false),
};

/**
 * What the server does with a command it cannot use: the sender is sent the `commandRejected` event naming the command
 * (cut to 64 characters) and why, the refusal is logged as a warning and never as an error, and nothing else changes; nobody
 * else is sent anything. The protocol-surface area's rows P5 (a spectator's other commands), P6 (a command the channel does
 * not know), P7 (arguments a command cannot use, or a sender who may not send it), P12, P14 (the most a chat message may
 * hold, and how many commands a participant may send) and P15. The engine's own checks on a prompt's arguments are not
 * this area's.
 */
describe('Command rejections', function () {
    serverIntegration(function (contextRef) {
        describe('a command the channel does not know', function () {
            it('is refused on the lobby channel, even when it names a server-internal method, and nobody else is sent anything', async function () {
                const { owner, guest } = await contextRef.harness.createLobbyWithGuestAsync({}, {}, { isPrivate: true });
                const guestEvents = guest.receivedEvents().length;
                const log = watchServerLog();

                // would empty the lobby's user list if it ran
                await owner.sendLobbyMessageAsync('cleanLobby');

                expectRefused(owner, log, [{ command: 'cleanLobby', reason: CommandRejectionReason.UnknownCommand }]);
                expect(guest.receivedEvents().length).toBe(guestEvents);

                await guest.sendChatMessageAsync('still here');
                expect(owner.lobbyChatFrom(guest)).toEqual(['still here']);
            });

            it('is refused on the game channel, even when it names a server-internal method, and nobody else is sent anything', async function () {
                const { first: player, second: opponent } = await contextRef.harness.startQuickGameAsync();
                const opponentEvents = opponent.receivedEvents().length;
                const log = watchServerLog();

                // would add to an arbitrary field on the player and log "sets allowlistProbe to ..." if it ran
                await player.sendGameMessageAsync('changeStat', 'allowlistProbe', 5);

                expectRefused(player, log, [{ command: 'changeStat', reason: CommandRejectionReason.UnknownCommand }]);
                expect(opponent.receivedEvents().length).toBe(opponentEvents);
            });

            it('includes resetActionTimer, which the client no longer sends', async function () {
                const { first: player, second: opponent } = await contextRef.harness.startQuickGameAsync();
                const opponentEvents = opponent.receivedEvents().length;
                const log = watchServerLog();

                await player.sendGameMessageAsync('resetActionTimer');

                expectRefused(player, log, [{ command: 'resetActionTimer', reason: CommandRejectionReason.UnknownCommand }]);
                expect(opponent.receivedEvents().length).toBe(opponentEvents);
            });

            it('is named to the sender cut to 64 characters', async function () {
                const { first: player } = await contextRef.harness.startQuickGameAsync();
                const log = watchServerLog();

                await player.sendGameMessageAsync('x'.repeat(1_000));

                expectRefused(player, log, [{ command: 'x'.repeat(64), reason: CommandRejectionReason.UnknownCommand }]);
            });

            it('is named by its type when it is not a string, on either channel', async function () {
                const { first: player } = await contextRef.harness.startQuickGameAsync();
                const log = watchServerLog();
                // an object whose \`toString\` is not a function cannot be turned into a string at all
                const notAString = { toString: 'not a function' };

                await player.socket.simulateClientEmit('lobby', notAString);
                await player.socket.simulateClientEmit('game', notAString);

                const refused = { command: '<object>', reason: CommandRejectionReason.UnknownCommand };
                expectRefused(player, log, [refused, refused]);
            });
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

            it('refuses every other lobby command, and one naming a server-internal method, changing nothing', async function () {
                const { owner, guest, spectator } = await watchedGameAsync();
                const before = eventCounts([owner, guest]);
                const log = watchServerLog();

                const refused: string[] = [];
                for (const [command, send] of Object.entries(sendLikeAPlayer)) {
                    if (!spectatorCommands.has(command)) {
                        await send(spectator);
                        refused.push(command);
                    }
                }
                // would empty the lobby's user list if it ran
                await spectator.sendLobbyMessageAsync('cleanLobby');
                refused.push('cleanLobby');

                expectRefused(spectator, log, refused.map((command) => ({ command, reason: CommandRejectionReason.UnknownCommand })));
                expect(eventCounts([owner, guest])).toEqual(before);
                expect(owner.gameState.winners).toEqual([]);
            });

            it('refuses retransmitGameMessages with indices that are not whole numbers', async function () {
                const { owner, spectator } = await watchedGameAsync();
                const ownerEvents = owner.receivedEvents().length;
                const log = watchServerLog();

                await spectator.sendLobbyMessageAsync(LobbyCommand.RetransmitGameMessages, 'first', 'last');

                expectRefused(spectator, log, [{ command: LobbyCommand.RetransmitGameMessages, reason: CommandRejectionReason.InvalidArguments }]);
                expect(spectator.receivedEvents('retransmitResponse')).toEqual([]);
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

        describe('a request for game log entries again, sent too often', function () {
            const { perWindow, windowMs } = Lobby.GameMessageResendLimit;

            /** Asks for the first entry of the game log again, `count` times. */
            async function askAgainAsync(client: TestClient, count: number): Promise<void> {
                for (let i = 0; i < count; i++) {
                    await client.retransmitGameMessagesAsync(0, 1);
                }
            }

            it('is answered up to the limit, refused past it until the window has passed, and answered again after', async function () {
                const { harness } = contextRef;
                const { owner, guest } = await harness.startLiveGameAsync({}, {}, { isPrivate: true });
                await askAgainAsync(owner, perWindow);
                const log = watchServerLog();

                await owner.retransmitGameMessagesAsync(0, 1);
                const answeredWithinWindow = owner.receivedEvents('retransmitResponse').length;
                await guest.retransmitGameMessagesAsync(0, 1);
                await harness.clock.advanceAsync(windowMs);
                await owner.retransmitGameMessagesAsync(0, 1);

                expectRefused(owner, log, [{ command: LobbyCommand.RetransmitGameMessages, reason: CommandRejectionReason.RateLimited }]);
                expect(answeredWithinWindow).toBe(perWindow);
                expect(owner.receivedEvents('retransmitResponse').length).withContext('after the window')
                    .toBe(perWindow + 1);
                expect(guest.rejections).withContext('each client has a limit of its own')
                    .toEqual([]);
                expect(guest.receivedEvents('retransmitResponse').length).toBe(1);
            });

            it('limits a spectator the same way', async function () {
                const { harness } = contextRef;
                const { lobbyId } = await harness.startLiveGameAsync();
                const spectator = harness.createClient({ authenticated: true });
                expect((await spectator.spectateGameAsync(lobbyId)).status).toBe(200);
                await spectator.connectAsync({ spectator: true });
                await askAgainAsync(spectator, perWindow);
                const log = watchServerLog();

                await spectator.retransmitGameMessagesAsync(0, 1);

                expectRefused(spectator, log, [{ command: LobbyCommand.RetransmitGameMessages, reason: CommandRejectionReason.RateLimited }]);
                expect(spectator.receivedEvents('retransmitResponse').length).toBe(perWindow);
            });
        });

        describe('commands of any kind, sent too often', function () {
            const { perWindow, windowMs } = Lobby.CommandLimit;
            const overLimit = (command: string): ICommandRejection => ({ command, reason: CommandRejectionReason.RateLimited });

            /** Sends `count` commands, each of which only turns the sender's typing indicator on or off. */
            async function sendTypingAsync(client: TestClient, count: number): Promise<void> {
                for (let i = 0; i < count; i++) {
                    await client.typingStateAsync(i % 2 === 0);
                }
            }

            /** How many times the server has logged refusing a command as over the limit. */
            function overLimitWarnings(log: IServerLogWatch): number {
                return log.warnings.calls.allArgs()
                    .filter(([message]) => typeof message === 'string' && message.includes(`(${CommandRejectionReason.RateLimited})`))
                    .length;
            }

            it('are taken up to the limit, then refused until the window has passed, with one notice and one warning for however many are refused', async function () {
                const { harness } = contextRef;
                const { owner, guest } = await privateLobbyAsync(harness);
                await sendTypingAsync(owner, perWindow);
                const log = watchServerLog();

                await owner.sendChatMessageAsync('one too many');
                await owner.sendChatMessageAsync('and another');
                // the guest's commands are counted apart from the owner's; this one also sends everyone the lobby state
                await guest.sendChatMessageAsync('mine is taken');
                const ownerChatWithinWindow = guest.lobbyChatFrom(owner);
                await harness.clock.advanceAsync(windowMs);
                await owner.sendChatMessageAsync('after the window');

                expectRefused(owner, log, [overLimit(LobbyCommand.SendChatMessage)]);
                expect(overLimitWarnings(log)).toBe(1);
                expect(ownerChatWithinWindow).toEqual([]);
                expect(guest.lobbyChatFrom(owner)).toEqual(['after the window']);
                expect(owner.lobbyChatFrom(guest)).toEqual(['mine is taken']);
                expect(guest.rejections).toEqual([]);
            });

            it('counts every command alike, on either channel, even one refused for another reason', async function () {
                const { owner, guest } = await privateLobbyAsync(contextRef.harness);
                for (let i = 0; i < perWindow; i++) {
                    if (i % 2 === 0) {
                        await owner.sendLobbyMessageAsync('notALobbyCommand');
                    } else {
                        // refused, as the lobby has no game yet
                        await owner.concedeAsync();
                    }
                }
                const refusedBefore = owner.rejections.length;

                await owner.sendChatMessageAsync('one too many');
                await guest.setReadyStatusAsync(true);

                expect(owner.rejections.slice(refusedBefore)).toEqual([overLimit(LobbyCommand.SendChatMessage)]);
                expect(guest.lobbyChatFrom(owner)).toEqual([]);
            });

            it('tells the sender again when they go over the limit again, once one of their commands has been taken', async function () {
                const { harness } = contextRef;
                const { owner } = await privateLobbyAsync(harness);

                await sendTypingAsync(owner, perWindow + 1);
                await harness.clock.advanceAsync(windowMs);
                await sendTypingAsync(owner, perWindow + 1);

                expect(owner.rejections).toEqual([overLimit(LobbyCommand.TypingState), overLimit(LobbyCommand.TypingState)]);
            });

            it('limits a spectator the same way', async function () {
                const { harness } = contextRef;
                const { lobbyId } = await harness.startLiveGameAsync();
                const spectator = harness.createClient({ authenticated: true });
                expect((await spectator.spectateGameAsync(lobbyId)).status).toBe(200);
                await spectator.connectAsync({ spectator: true });
                for (let i = 0; i < perWindow; i++) {
                    await spectator.sendLobbyMessageAsync('notASpectatorCommand');
                }
                const refusedBefore = spectator.rejections.length;

                await spectator.retransmitGameMessagesAsync(0, 1);

                expect(spectator.rejections.slice(refusedBefore)).toEqual([overLimit(LobbyCommand.RetransmitGameMessages)]);
                expect(spectator.receivedEvents('retransmitResponse')).toEqual([]);
            });
        });

        describe('a command for a game, sent while the lobby has none', function () {
            it('is refused, changing nothing: a game command, or a request for the game log', async function () {
                const { owner, guest } = await contextRef.harness.createLobbyWithGuestAsync({}, {}, { isPrivate: true });
                const log = watchServerLog();

                await owner.concedeAsync();
                await owner.clickCardAsync('Card_1');
                await owner.retransmitGameMessagesAsync(0, 10);

                expectRefused(owner, log, [GameCommand.Concede, GameCommand.CardClicked, LobbyCommand.RetransmitGameMessages]
                    .map((command) => ({ command, reason: CommandRejectionReason.NoGame })));
                expect(guest.rejections).toEqual([]);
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

        describe('a command the server cannot use', function () {
            for (const refused of refusedCommands) {
                it(`is refused, changing nothing: ${refused.sent}`, async function () {
                    const players = await refused.setUpAsync(contextRef.harness);
                    const sender = refused.sender?.(players) ?? players.owner;
                    const other = sender === players.owner ? players.guest : players.owner;
                    const before = refused.read(players);
                    const log = watchServerLog();

                    await refused.sendAsync(sender);
                    if (beforeAnyGame.has(refused.setUpAsync)) {
                        await other.setReadyStatusAsync(!other.ownLobbyEntry.ready);
                    }

                    expectRefused(sender, log, [{ command: refused.command, reason: refused.reason }]);
                    expect(other.rejections).toEqual([]);
                    expect(refused.read(players)).toEqual(before);
                });
            }
        });

        describe('a chat message as long as one may be', function () {
            const longest = 'a'.repeat(maxChatMessageLength);

            it('is delivered in the lobby', async function () {
                const { owner, guest } = await privateLobbyAsync(contextRef.harness);

                await owner.sendChatMessageAsync(longest);

                expect(owner.rejections).toEqual([]);
                expect(guest.lobbyChatFrom(owner)).toEqual([longest]);
            });

            it('is delivered in a game', async function () {
                const { owner, guest } = await runningGameAsync(contextRef.harness);

                await owner.sendGameChatAsync(longest);

                expect(owner.rejections).toEqual([]);
                expect(guest.gameChatFrom(owner)).toEqual([longest]);
            });
        });
    });
});

import { GamesToWinMode } from '../../../server/game/core/Constants';
import type { IBestOfThreeClientWinHistory } from '../../../server/gamenode/Lobby';
import { Bo3SetEndedReason } from '../../../server/gamenode/Lobby';
import { actionTimerLimits } from './ActionTimerLimits';
import { premierBestOfThree } from './MatchConfigs';
import type { ILobbyWithGuest, ServerTestHarness } from './ServerTestHarness';
import { initiativeChooserOf } from './ServerTestHarness';
import type { TestClient } from './TestClient';

/** A set's result once a player has won two of its games. */
export const wonTwoGames = { endedReason: Bo3SetEndedReason.WonTwoGames as const };

/** A set's result once `player` has conceded it, or forfeited it by leaving or running out of time in a game. */
export function concededBy(player: TestClient) {
    return { endedReason: Bo3SetEndedReason.Concede as const, concedingPlayerId: player.id };
}

/** The game chat line for a set `player` concedes or forfeits while the lobby has a game. */
export function setConcededLine(player: TestClient): string {
    return `${player.username} concedes the best-of-three set`;
}

/** The lobby alert for the move to a set's game `gameNumber` that both players confirmed. */
export function movedOnConfirmedLine(gameNumber: number): string {
    return `Both players confirmed. Proceeding to game ${gameNumber}.`;
}

/** The lobby alert for the move to a timed set's game `gameNumber` that the transition timer made. */
export function movedOnTimeExpiredLine(gameNumber: number): string {
    return `Time expired. Proceeding to game ${gameNumber}.`;
}

/** A private best-of-three lobby, which is never timed, with its first game started by the owner. */
export async function startPrivateSetAsync(harness: ServerTestHarness): Promise<ILobbyWithGuest> {
    return await harness.startLiveGameAsync({}, {}, { isPrivate: true, config: premierBestOfThree });
}

/**
 * A public best-of-three lobby with its first game started by the owner. A public set needs signed-in players; it is
 * timed when the server has action timers on.
 */
export async function startPublicSetAsync(harness: ServerTestHarness): Promise<ILobbyWithGuest> {
    return await harness.startLiveGameAsync({ authenticated: true }, { authenticated: true }, { config: premierBestOfThree });
}

/** Both players confirm going on from a set's game that has ended, which takes the lobby to the set's next game. */
export async function moveOnAsync({ owner, guest }: ILobbyWithGuest): Promise<void> {
    await owner.proceedToNextBo3GameAsync();
    await guest.proceedToNextBo3GameAsync();
}

/**
 * Both players mark themselves ready between a set's games, the owner first, which starts the set's next game.
 *
 * Throws, rather than failing an expectation, if no game starts.
 */
export async function startNextGameAsync({ owner, guest }: ILobbyWithGuest): Promise<void> {
    await owner.setReadyStatusAsync(true);
    await guest.setReadyStatusAsync(true);
    if (!owner.lobbyState?.gameOngoing || owner.gameState?.winners?.length !== 0) {
        throw new Error(`startNextGameAsync: no game of the set started in lobby ${owner.lobbyId}`);
    }
}

/**
 * Plays a timed game that has just started, a set's or not, to a draw: the player who chooses the initiative takes it, both
 * keep their hands, and both then run out of time together in the setup's resource step, the one prompt that runs both
 * players' timers at once.
 *
 * Throws, rather than failing an expectation, if the game does not end in a draw.
 */
export async function drawGameAsync(harness: ServerTestHarness, { owner, guest }: ILobbyWithGuest): Promise<void> {
    const { chooser, other } = initiativeChooserOf(owner, guest);
    await chooser.clickButtonAsync('Yourself');
    await chooser.clickButtonAsync('Keep');
    await other.clickButtonAsync('Keep');
    await harness.clock.advanceAsync(actionTimerLimits.turnTimeMs + actionTimerLimits.mainTimeMs);
    if (owner.gameState?.winners?.length !== 2) {
        throw new Error(`drawGameAsync: the game in lobby ${owner.lobbyId} did not end in a draw; its winners are ${JSON.stringify(owner.gameState?.winners)}`);
    }
}

/**
 * A set's win history as its players are sent it once its first game has started: the game it is at, each player's
 * games won, both players' names, and how the set ended if it has.
 */
export function setHistoryOf(
    { owner, guest }: Pick<ILobbyWithGuest, 'owner' | 'guest'>,
    currentGameNumber: number,
    [ownerWins, guestWins]: [number, number],
    setEndResult?: IBestOfThreeClientWinHistory['setEndResult']
): IBestOfThreeClientWinHistory {
    return {
        gamesToWinMode: GamesToWinMode.BestOfThree,
        currentGameNumber,
        winsPerPlayer: { [owner.id]: ownerWins, [guest.id]: guestWins },
        ...(setEndResult ? { setEndResult } : {}),
        playerNames: { [owner.id]: owner.username, [guest.id]: guest.username },
    };
}

import type { IScriptedGameOptions } from '../../../server/gamenode/Lobby';
import type { IScriptedGame, ServerTestHarness } from './ServerTestHarness';

/**
 * A scripted game at player1's action that {@link winOnBaseDamageAsync} wins for them: their Wampa's attack defeats
 * player2's 30-HP base with 26 damage on it. A base defeated is the one end of a game that an undo can go back past.
 */
export async function aboutToWinOnBaseDamageAsync(harness: ServerTestHarness, options: IScriptedGameOptions = {}): Promise<IScriptedGame> {
    return await harness.startScriptedGameAsync({
        phase: 'action',
        player1: { groundArena: ['wampa'] },
        player2: { base: { card: 'kestro-city', damage: 26 } },
    }, options);
}

/**
 * Plays the attack that wins player1 an {@link aboutToWinOnBaseDamageAsync} game.
 *
 * Throws, rather than failing an expectation, if player1 does not win.
 */
export async function winOnBaseDamageAsync({ lobbyId, player1, player2 }: IScriptedGame): Promise<void> {
    await player1.clickCardAsync(player1.cardNamed('Wampa').uuid);
    await player1.clickCardAsync(player1.cardNamed('Kestro City', player2).uuid);
    const winners = player1.gameState?.winners;
    if (winners?.length !== 1 || winners[0] !== player1.username) {
        throw new Error(`winOnBaseDamageAsync: player1 did not win the game in lobby ${lobbyId}; its winners are ${JSON.stringify(winners)}`);
    }
}

/** A scripted game that player1 has just won by defeating player2's base ({@link aboutToWinOnBaseDamageAsync}). */
export async function gameWonOnBaseDamageAsync(harness: ServerTestHarness, options: IScriptedGameOptions = {}): Promise<IScriptedGame> {
    const game = await aboutToWinOnBaseDamageAsync(harness, options);
    await winOnBaseDamageAsync(game);
    return game;
}

import { CardPool, GamesToWinMode, SwuGameFormat } from '../game/core/Constants';
import type { IQueueFormatKey } from './QueueHandler';

/** A format, with the card pools and best-of modes it can be played in. */
interface IFormatModes {
    format: SwuGameFormat;
    cardPools: readonly CardPool[];
    gamesToWinModes: readonly GamesToWinMode[];
}

/** Every combination of format, card pool and best-of mode a table allows. */
function combinationsOf(table: readonly IFormatModes[]): readonly IQueueFormatKey[] {
    return table.flatMap(({ format, cardPools, gamesToWinModes }) =>
        cardPools.flatMap((cardPool) => gamesToWinModes.map((gamesToWinMode) => ({ format, cardPool, gamesToWinMode })))
    );
}

/** Whether `combinations` includes this one; the values may be anything a request sent. */
function isOneOf(
    combinations: readonly IQueueFormatKey[],
    key: { format: unknown; cardPool: unknown; gamesToWinMode: unknown }
): key is IQueueFormatKey {
    return combinations.some((combination) =>
        combination.format === key.format && combination.cardPool === key.cardPool && combination.gamesToWinMode === key.gamesToWinMode
    );
}

const bothBestOfModes = [GamesToWinMode.BestOfOne, GamesToWinMode.BestOfThree];

// Both tables list every card pool a format can be played in, including the next set's, all year, so that a preview
// season needs only the client's change: the client offers the next set's pool only while one is in preview. Outside a
// preview, Premier's and Eternal's next-set pool is the same as their current one, but Limited's has no set at all, so
// deck validation refuses every deck for it until the next Limited set is in preview.

/**
 * The matchmaking queues that exist: each format with the card pools and best-of modes it can be queued in.
 * `enter-queue` refuses anything else. The client's `QueueFormatConfigs` (`forceteki-client`, `_constants/constants.ts`)
 * decides what the quick match page offers, which must be a subset of this.
 */
export const queueFormatKeys = combinationsOf([
    { format: SwuGameFormat.Premier, cardPools: [CardPool.Current, CardPool.NextSet], gamesToWinModes: bothBestOfModes },
    { format: SwuGameFormat.Eternal, cardPools: [CardPool.Current, CardPool.NextSet], gamesToWinModes: bothBestOfModes },
    { format: SwuGameFormat.Limited, cardPools: [CardPool.Current, CardPool.NextSet], gamesToWinModes: [GamesToWinMode.BestOfOne] },
]);

/**
 * The custom lobbies a player may create: each format with the card pools and best-of modes it can be played in.
 * `create-lobby` refuses anything else. The client's `LobbyFormatConfigs` (`forceteki-client`, `_constants/constants.ts`)
 * decides what the create-lobby form offers, which must be a subset of this.
 */
export const lobbyFormatKeys = combinationsOf([
    { format: SwuGameFormat.Premier, cardPools: [CardPool.Current, CardPool.NextSet], gamesToWinModes: bothBestOfModes },
    { format: SwuGameFormat.Eternal, cardPools: [CardPool.Current, CardPool.NextSet], gamesToWinModes: bothBestOfModes },
    { format: SwuGameFormat.Open, cardPools: [CardPool.Unlimited], gamesToWinModes: bothBestOfModes },
    { format: SwuGameFormat.Limited, cardPools: [CardPool.Current, CardPool.NextSet, CardPool.Unlimited], gamesToWinModes: bothBestOfModes },
    { format: SwuGameFormat.FauxSuns, cardPools: [CardPool.Unlimited], gamesToWinModes: [GamesToWinMode.BestOfOne] },
]);

/** Whether there is a matchmaking queue for this combination; the values may be anything a request sent. */
export function isQueueFormatKey(key: { format: unknown; cardPool: unknown; gamesToWinMode: unknown }): key is IQueueFormatKey {
    return isOneOf(queueFormatKeys, key);
}

/** Whether a custom lobby may be created for this combination; the values may be anything a request sent. */
export function isLobbyFormatKey(key: { format: unknown; cardPool: unknown; gamesToWinMode: unknown }): key is IQueueFormatKey {
    return isOneOf(lobbyFormatKeys, key);
}

/** Whether a lobby of this format may play a best-of-three set, with any card pool. */
export function isBestOfThreeFormat(format: SwuGameFormat): boolean {
    return lobbyFormatKeys.some((key) => key.format === format && key.gamesToWinMode === GamesToWinMode.BestOfThree);
}

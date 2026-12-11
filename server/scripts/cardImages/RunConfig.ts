import type { ICardImageSetConfig } from '../../utils/cardImages/CardImageSetConfig';
import { getCardImageSetConfig } from '../../utils/cardImages/CardImageSetConfig';
import { CardImagesUsageError } from './CardImagesErrors';

/** Command-line settings that override a set's card-image config. */
export interface ISetConfigOverrides {

    /** `--max-attempts`: probe card numbers only up to this one. It can lower the set's card count, never raise it. */
    maxAttempts?: number;

    /** `--leader-attempts`: probe card numbers up to this one for a second leader face. */
    leaderAttempts?: number;
}

/** A set's card-image config for one run, with the command line's overrides applied. */
export interface IRunSetConfig extends ICardImageSetConfig {

    /**
     * The highest card number the probing fallback tries: the set's card count, or a lower
     * `--max-attempts`. The card count itself never changes, since the index and swudb checks use it.
     */
    readonly probeLimit: number;
}

/**
 * A set's card-image config with the command line's overrides applied. It refuses a `--max-attempts`
 * above the set's card count, since no card is numbered there. Like the Python script, it also refuses
 * one that stops before one of the set's extra leader numbers, since those leaders would never be probed.
 */
export function resolveSetConfig(setCode: string, overrides: ISetConfigOverrides): IRunSetConfig {
    const config = getCardImageSetConfig(setCode);
    if (overrides.maxAttempts > config.cardCount) {
        throw new CardImagesUsageError(
            `--max-attempts ${overrides.maxAttempts} is above ${setCode}'s card count of ${config.cardCount}. ` +
            'It can only lower how far probing goes; the card count is in SwuSetData.ts.'
        );
    }

    const resolved: IRunSetConfig = {
        ...config,
        probeLimit: overrides.maxAttempts ?? config.cardCount,
        leaderProbeLimit: overrides.leaderAttempts ?? config.leaderProbeLimit,
    };

    const unreachableLeaders = Array.from(resolved.extraLeaderNumbers)
        .filter((cardNumber) => cardNumber > resolved.probeLimit)
        .sort((a, b) => a - b);

    if (unreachableLeaders.length > 0) {
        throw new CardImagesUsageError(
            `--max-attempts ${resolved.probeLimit} stops before ${setCode}'s extra leader number(s) ${unreachableLeaders.join(', ')}. ` +
            `Pass at least ${unreachableLeaders[unreachableLeaders.length - 1]}, or leave it out.`
        );
    }

    return resolved;
}

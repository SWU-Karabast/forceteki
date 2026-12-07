import type { ICardImageSetConfig } from '../../utils/cardImages/CardImageSetConfig';
import { getCardImageSetConfig } from '../../utils/cardImages/CardImageSetConfig';
import { CardImagesUsageError } from './CardImagesErrors';

/** Command-line settings that override a set's card-image config. */
export interface ISetConfigOverrides {

    /** `--max-attempts`: the highest card number to probe, in place of the set's scan limit. */
    maxAttempts?: number;

    /** `--leader-attempts`: probe card numbers up to this one for a second leader face. */
    leaderAttempts?: number;
}

/**
 * A set's card-image config with the command line's overrides applied. Like the Python script, it
 * refuses a set whose extra leader numbers lie beyond the scan limit, since those leaders would
 * never be probed.
 */
export function resolveSetConfig(setCode: string, overrides: ISetConfigOverrides): ICardImageSetConfig {
    const config = getCardImageSetConfig(setCode);
    const resolved: ICardImageSetConfig = {
        ...config,
        scanLimit: overrides.maxAttempts ?? config.scanLimit,
        leaderProbeLimit: overrides.leaderAttempts ?? config.leaderProbeLimit,
    };

    const unreachableLeaders = Array.from(resolved.extraLeaderNumbers)
        .filter((cardNumber) => cardNumber > resolved.scanLimit)
        .sort((a, b) => a - b);

    if (unreachableLeaders.length > 0) {
        throw new CardImagesUsageError(
            `${setCode} has extra leader number(s) ${unreachableLeaders.join(', ')} above its scan limit of ${resolved.scanLimit}. ` +
            'Raise the scan limit in CardImageSetConfig.ts, or pass a larger --max-attempts.'
        );
    }

    return resolved;
}

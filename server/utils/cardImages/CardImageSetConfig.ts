import { SwuSetId } from '../deck/SwuSetData';

/**
 * Per-set settings for finding a set's card images on swudb, carried over from the special cases
 * the Python image pipeline (`forceteki-client/images-scripts/process_cards.py`) hardcodes.
 *
 * Discovery normally lists a set's cards through swudb's API and needs none of this. These settings
 * matter when it falls back to probing image URLs number by number, and for backfills of older sets.
 */
export interface ICardImageSetConfig {

    /**
     * Highest card number to probe. This is a scan limit, not the printed set size: some sets
     * number cards past their printed total (Homeworlds' extra common bases), and probing a few
     * numbers too many only costs a few not-found responses.
     */
    readonly scanLimit: number;

    /** Card numbers up to this one are probed for a second leader face (`-portrait`, then `-back`). */
    readonly leaderProbeLimit: number;

    /** Leaders numbered above {@link leaderProbeLimit}, which are probed for a second face as well. */
    readonly extraLeaderNumbers: ReadonlySet<number>;

    /**
     * Leaders whose two faces are both landscape. They have no primary (`NNN`) image; their faces
     * are stored as `NNN-base` and `NNN-base2` instead.
     */
    readonly landscapeDoubleLeaderNumbers: ReadonlySet<number>;

    /**
     * Digit widths to try, in order, when building a swudb image URL from a card number. Nearly every
     * set zero-pads to three digits; TS26 uses two, except leaders 1 and 2, which use one. Files are
     * always stored with three digits whatever width swudb uses.
     */
    readonly swudbNumberWidths: readonly number[];
}

const defaultCardImageSetConfig: ICardImageSetConfig = {
    scanLimit: 265,
    leaderProbeLimit: 30,
    extraLeaderNumbers: new Set<number>(),
    landscapeDoubleLeaderNumbers: new Set<number>(),
    swudbNumberWidths: [3],
};

/** Settings that differ from {@link defaultCardImageSetConfig}, keyed by upper-case set code. */
const cardImageSetOverrides = new Map<string, Partial<ICardImageSetConfig>>([
    [SwuSetId.TWI.toUpperCase(), { landscapeDoubleLeaderNumbers: new Set([17]) }],
    [SwuSetId.IBH.toUpperCase(), { scanLimit: 110, extraLeaderNumbers: new Set([53]) }],
    [SwuSetId.TS26.toUpperCase(), { scanLimit: 100, swudbNumberWidths: [2, 1] }],
    [SwuSetId.HMW.toUpperCase(), { scanLimit: 272 }],
    [SwuSetId.IC27.toUpperCase(), { scanLimit: 200 }],
]);

/**
 * The card-image settings for a set. A set with no special cases gets the defaults, so a new set
 * only needs an entry here if it differs (most often its {@link ICardImageSetConfig.scanLimit}).
 * @param setCode The set code as used in image paths, such as `IC27`; matched case-insensitively.
 */
export function getCardImageSetConfig(setCode: string): ICardImageSetConfig {
    return { ...defaultCardImageSetConfig, ...cardImageSetOverrides.get(setCode.toUpperCase()) };
}

/** The set codes that have settings other than the defaults, for checking the table itself. */
export function getConfiguredCardImageSetCodes(): string[] {
    return Array.from(cardImageSetOverrides.keys());
}

/**
 * True if a card number should be probed for a second leader face.
 * @param set A set code, or a set's config with any command-line overrides applied (such as the
 * card-image tool's `--leader-attempts`).
 */
export function isLeaderCandidate(set: string | ICardImageSetConfig, cardNumber: number): boolean {
    const config = configFor(set);
    return cardNumber <= config.leaderProbeLimit || config.extraLeaderNumbers.has(cardNumber);
}

/**
 * True if a card is a leader whose two faces are both landscape, stored as `NNN-base` and `NNN-base2`.
 * @param set A set code, or a set's config.
 */
export function isLandscapeDoubleLeader(set: string | ICardImageSetConfig, cardNumber: number): boolean {
    return configFor(set).landscapeDoubleLeaderNumbers.has(cardNumber);
}

function configFor(set: string | ICardImageSetConfig): ICardImageSetConfig {
    return typeof set === 'string' ? getCardImageSetConfig(set) : set;
}

import { Contract } from '../../game/core/utils/Contract';
import { findSwuSet, SwuSetId } from '../deck/SwuSetData';

/**
 * Per-set settings for finding a set's card images on swudb. The card count comes from the set's
 * entry in `SwuSetData`. The other settings are the special cases the Python image pipeline
 * (`forceteki-client/images-scripts/process_cards.py`) hardcodes.
 *
 * Discovery normally lists a set's cards through swudb's API, and of these settings it needs only the
 * card count, to check that list. The others matter when it falls back to probing image URLs number by
 * number, and for backfills of older sets.
 */
export interface ICardImageSetConfig {

    /**
     * The set's card count from `SwuSetData`, which is also the highest number of its normal
     * printings. Probing stops there, and an index may not list a card above it.
     */
    readonly cardCount: number;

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

/** The settings that most sets share. The card count is each set's own. */
type ICardImageSetSpecialCases = Omit<ICardImageSetConfig, 'cardCount'>;

const defaultSpecialCases: ICardImageSetSpecialCases = {
    leaderProbeLimit: 30,
    extraLeaderNumbers: new Set<number>(),
    landscapeDoubleLeaderNumbers: new Set<number>(),
    swudbNumberWidths: [3],
};

/** Settings that differ from {@link defaultSpecialCases}, keyed by upper-case set code. */
const specialCasesBySet = new Map<string, Partial<ICardImageSetSpecialCases>>([
    [SwuSetId.TWI.toUpperCase(), { landscapeDoubleLeaderNumbers: new Set([17]) }],
    [SwuSetId.IBH.toUpperCase(), { extraLeaderNumbers: new Set([53]) }],
    [SwuSetId.TS26.toUpperCase(), { swudbNumberWidths: [2, 1] }],
]);

/** True if the set is in `SwuSetData`, which every set needs before the card-image tool can work on it. */
export function hasCardImageSetConfig(setCode: string): boolean {
    return findSwuSet(setCode) !== undefined;
}

/**
 * The card-image settings for a set in `SwuSetData`. A set with no special cases gets the defaults,
 * so a new set needs an entry here only if it differs.
 * @param setCode The set code as used in image paths, such as `IC27`; matched case-insensitively.
 */
export function getCardImageSetConfig(setCode: string): ICardImageSetConfig {
    const set = findSwuSet(setCode);
    Contract.assertNotNullLike(set, `Set ${setCode} isn't in SwuSetData, so it has no card count`);

    return { ...defaultSpecialCases, ...specialCasesBySet.get(setCode.toUpperCase()), cardCount: set.cardCount };
}

/** The set codes that have special cases, for checking the table itself. */
export function getSpecialCaseCardImageSetCodes(): string[] {
    return Array.from(specialCasesBySet.keys());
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

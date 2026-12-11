import type { ICardImageSetConfig } from '../../../utils/cardImages/CardImageSetConfig';
import { CardImagesError } from '../CardImagesErrors';
import type { ISwudbSet, ISwudbSetInfo } from './SwudbApi';

/**
 * A set's card count in `SwuSetData` disagrees with swudb: swudb publishes a different count, or
 * reveals a card numbered above ours. The run fails rather than carrying on, because one of the two is
 * wrong and only a person can tell which; a failed job is what gets someone's attention.
 *
 * Deliberately not a {@link SwudbApiError}: those mean swudb's API is broken, and the update run falls
 * back to probing image URLs, which would only meet the same disagreement again.
 */
export class SetSizeMismatchError extends CardImagesError {
    public readonly setCode: string;

    public constructor(setCode: string, detail: string) {
        super(`${detail} Check the card count printed on the set's cards, and correct SwuSetData.ts if ours is the wrong one.`);
        this.name = 'SetSizeMismatchError';
        this.setCode = setCode;
    }
}

/** How a set's card count compares with swudb's, when they don't disagree. */
export enum SwudbSetSizeComparison {
    Matches = 'matches',

    /** swudb doesn't list the set, or lists it without a card count (as it does Homeworlds), so there's nothing to compare. */
    NotPublished = 'notPublished',
}

/**
 * Compares a set's card count with the one swudb's `getAllSets` publishes.
 * @param swudbSets Every set `getAllSets` lists; the set is looked for among their children too.
 * @throws {SetSizeMismatchError} when the counts differ.
 */
export function compareSwudbSetSize(setCode: string, config: ICardImageSetConfig, swudbSets: readonly ISwudbSet[]): SwudbSetSizeComparison {
    const swudbSet = findSwudbSet(setCode, swudbSets);
    if (swudbSet?.cardCount == null) {
        return SwudbSetSizeComparison.NotPublished;
    }

    if (swudbSet.cardCount !== config.cardCount) {
        throw new SetSizeMismatchError(setCode, `swudb says ${setCode} has ${swudbSet.cardCount} cards, but SwuSetData.ts says ${config.cardCount}.`);
    }

    return SwudbSetSizeComparison.Matches;
}

/**
 * Checks that swudb reveals no card numbered above the set's card count. The index would refuse such a
 * card, so the run stops before any of the set's images are processed.
 * @throws {SetSizeMismatchError} naming every card above the count.
 */
export function checkRevealedCardNumbers(setInfo: ISwudbSetInfo, config: ICardImageSetConfig): void {
    const aboveCount = setInfo.cards.filter((card) => card.number > config.cardCount);
    if (aboveCount.length > 0) {
        const cards = aboveCount.map((card) => `${card.number} (${card.name})`).join(', ');
        throw new SetSizeMismatchError(
            setInfo.setCode,
            `swudb reveals ${setInfo.setCode} card(s) ${cards}, above the card count of ${config.cardCount} in SwuSetData.ts.`
        );
    }
}

function findSwudbSet(setCode: string, swudbSets: readonly ISwudbSet[]): ISwudbSet | undefined {
    for (const set of swudbSets) {
        const found = set.code.toUpperCase() === setCode.toUpperCase() ? set : findSwudbSet(setCode, set.children);
        if (found) {
            return found;
        }
    }

    return undefined;
}

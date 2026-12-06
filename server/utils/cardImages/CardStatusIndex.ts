import { z } from 'zod';
import { isCardImageSetCode } from './CardImageKeys';
import { CardImageOrientation, CardImageSource } from './CardImageLabels';
import { getCardImageSetConfig } from './CardImageSetConfig';

/**
 * A set's card-status index (`cards/{SET}/index.json`): one entry per card that has a main file,
 * summarizing that file's labels so the game server can read one small file instead of every image.
 *
 * The index is a cache, not a source of truth. The card-image tool keeps it current and can rebuild
 * it from the images' labels at any time. The server never uses an index that fails
 * {@link checkCardStatusIndex}; it keeps the last one that passed.
 */

export const cardStatusIndexVersion = 1;

const cardStatusIndexCardSchema = z.object({
    number: z.number().int()
        .positive(),

    /** swudb's title for the card; empty when the card was found by probing image URLs. */
    name: z.string(),
    orientation: z.enum(CardImageOrientation),
    source: z.enum(CardImageSource),
    sourceEtag: z.string().optional(),
    pinned: z.boolean(),

    /** When S3 last wrote the card's main file, as of the last time the index checked. */
    mainFileModified: z.iso.datetime(),
});

const cardStatusIndexSchema = z.object({
    version: z.literal(cardStatusIndexVersion),
    set: z.string().refine(isCardImageSetCode, 'must be upper-case letters and digits'),

    /** True while the set is in preview; a full run uses it to find sets that have just been released. */
    preview: z.boolean(),
    builtAt: z.iso.datetime(),

    /**
     * True only when the run that built the index was explicitly told cards may have been removed.
     * Otherwise an index that drops a card is rejected, since the tool never deletes images.
     */
    removalsAllowed: z.boolean().optional(),
    cards: z.array(cardStatusIndexCardSchema),
});

export type ICardStatusIndexCard = z.infer<typeof cardStatusIndexCardSchema>;
export type ICardStatusIndex = z.infer<typeof cardStatusIndexSchema>;

/** Why an index was rejected. */
export enum CardStatusIndexProblem {
    NotJson = 'notJson',
    BadFormat = 'badFormat',
    WrongSet = 'wrongSet',
    DuplicateCard = 'duplicateCard',
    CardNumberOutOfRange = 'cardNumberOutOfRange',
    CardsMissing = 'cardsMissing',
}

/**
 * The outcome of checking an index. Each side declares the other's fields as `never`, as zod's own
 * safe-parse result does, so callers can read `problem` and `detail` after testing `valid` even
 * though the server doesn't compile with strict null checks.
 */
export type CardStatusIndexCheckResult =
  | { valid: true; index: ICardStatusIndex; problem?: never; detail?: never }
  | { valid: false; index?: never; problem: CardStatusIndexProblem; detail: string };

export interface ICardStatusIndexCheckOptions {

    /** The set the index was fetched for, such as `IC27`. */
    setCode: string;

    /** The last index accepted for this set, if there is one. */
    lastGood?: ICardStatusIndex;
}

const maxIssuesInDetail = 5;

/** Parses an index file's text and checks it with {@link checkCardStatusIndex}. */
export function parseCardStatusIndex(json: string, options: ICardStatusIndexCheckOptions): CardStatusIndexCheckResult {
    let raw: unknown;
    try {
        raw = JSON.parse(json);
    } catch (error) {
        return invalid(CardStatusIndexProblem.NotJson, `The index is not valid JSON: ${(error as Error).message}`);
    }

    return checkCardStatusIndex(raw, options);
}

/**
 * Checks an index before it is used. It must:
 * - match the index format;
 * - be for the expected set;
 * - list each card number once, within the set's scan limit;
 * - still list every card the last accepted index listed, unless it allows removals.
 */
export function checkCardStatusIndex(raw: unknown, options: ICardStatusIndexCheckOptions): CardStatusIndexCheckResult {
    const parsed = cardStatusIndexSchema.safeParse(raw);
    if (!parsed.success) {
        return invalid(CardStatusIndexProblem.BadFormat, `The index doesn't match the index format: ${describeIssues(parsed.error.issues)}`);
    }

    const index = parsed.data;
    if (index.set !== options.setCode) {
        return invalid(CardStatusIndexProblem.WrongSet, `The index is for set ${index.set}, not ${options.setCode}`);
    }

    const scanLimit = getCardImageSetConfig(index.set).scanLimit;
    const listedNumbers = new Set<number>();
    for (const card of index.cards) {
        if (listedNumbers.has(card.number)) {
            return invalid(CardStatusIndexProblem.DuplicateCard, `Card ${card.number} is listed more than once`);
        }
        if (card.number > scanLimit) {
            return invalid(CardStatusIndexProblem.CardNumberOutOfRange, `Card ${card.number} is above ${index.set}'s scan limit of ${scanLimit}`);
        }
        listedNumbers.add(card.number);
    }

    if (options.lastGood && !index.removalsAllowed) {
        const missingNumbers = options.lastGood.cards
            .map((card) => card.number)
            .filter((number) => !listedNumbers.has(number));

        if (missingNumbers.length > 0) {
            return invalid(
                CardStatusIndexProblem.CardsMissing,
                `Cards ${missingNumbers.join(', ')} were in the last accepted index but are missing, and the index doesn't allow removals`
            );
        }
    }

    return { valid: true, index };
}

function invalid(problem: CardStatusIndexProblem, detail: string): CardStatusIndexCheckResult {
    return { valid: false, problem, detail };
}

function describeIssues(issues: readonly { path: PropertyKey[]; message: string }[]): string {
    const described = issues
        .slice(0, maxIssuesInDetail)
        .map((issue) => (issue.path.length > 0 ? `${issue.path.map(String).join('.')}: ` : '') + issue.message);

    const more = issues.length > maxIssuesInDetail ? ` (and ${issues.length - maxIssuesInDetail} more)` : '';
    return described.join('; ') + more;
}

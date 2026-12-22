import { z } from 'zod';
import { Contract } from '../../game/core/utils/Contract';

/**
 * Labels are the S3 object metadata the card-image tool writes with every card image, in the same
 * upload as the image itself, so a file and its labels can never disagree. They are the source of
 * truth for where each image came from; a set's card-status index is a summary of them.
 *
 * Every image carries the file labels ({@link ICardImageFileLabels}). A card's main file (its English,
 * standard, large image; see `cardMainFileLocation`) also carries the card's facts
 * ({@link ICardMainFileLabels}). So does a token's main file (its English standard image; see
 * `tokenMainFileKey`), so a token corrected by hand can be pinned like a card. Token mode looks up no
 * names, so a token's name label holds its swudb id, such as `T01`, unless a name was set by hand.
 *
 * S3 stores each label as an `x-amz-meta-<key>` header. Keys are lower case, because S3 lowercases
 * them anyway, and values must be ASCII, so card names are URI-encoded.
 */

export enum CardImageLabelKey {
    Source = 'kb-source',
    SourceEtag = 'kb-source-etag',
    ProcessingVersion = 'kb-processing-version',
    CardName = 'kb-card-name',
    Orientation = 'kb-orientation',
    Pinned = 'kb-pinned',
}

/** Where an image file came from. */
export enum CardImageSource {

    /** swudb, the source of English images. */
    Swudb = 'swudb',

    /** The FFG card database, the source of localized images. */
    Ffg = 'ffg',

    /** FFG's English image, used when swudb has none (the tool's opt-in English fallback). */
    FfgEnglish = 'ffgEnglish',

    /** A copy of the card's English image, standing in for a localized image FFG hasn't published. */
    EnglishCopy = 'englishCopy',

    /** Uploaded by hand through the tool as a correction. */
    Manual = 'manual',
}

export enum CardImageOrientation {
    Portrait = 'portrait',
    Landscape = 'landscape',
}

/** The labels every card image carries. */
export interface ICardImageFileLabels {
    source: CardImageSource;

    /** The ETag of the source image this file was made from, when the source sent one. */
    sourceEtag?: string;

    /**
     * The tool's image-processing version when this file was made. Raising it lets a deliberate
     * change to image settings find the files made with older settings.
     */
    processingVersion: number;
}

/** The labels on a card's main file: the file labels plus the card's facts. */
export interface ICardMainFileLabels extends ICardImageFileLabels {
    cardName: string;

    /** The orientation of the main file's image. */
    orientation: CardImageOrientation;

    /** True once someone has corrected the card by hand; scheduled runs leave pinned cards alone. */
    pinned: boolean;
}

const printableAsciiPattern = /^[\x20-\x7e]*$/;

const fileLabelsSchema = z.object({
    [CardImageLabelKey.Source]: z.enum(CardImageSource),
    [CardImageLabelKey.SourceEtag]: z.string().optional(),
    [CardImageLabelKey.ProcessingVersion]: z.string().regex(/^[1-9]\d*$/)
        .transform(Number),
});

const mainFileLabelsSchema = fileLabelsSchema.extend({
    [CardImageLabelKey.CardName]: z.string().refine(isUriDecodable, 'must be URI-encoded')
        .transform(decodeURIComponent),
    [CardImageLabelKey.Orientation]: z.enum(CardImageOrientation),
    [CardImageLabelKey.Pinned]: z.enum(['true', 'false']).transform((value) => value === 'true'),
});

/** The S3 metadata to upload with an image other than a card's main file. */
export function writeCardImageFileLabels(labels: ICardImageFileLabels): Record<string, string> {
    Contract.assertTrue(
        Number.isInteger(labels.processingVersion) && labels.processingVersion >= 1,
        `Processing version must be a positive integer, got ${labels.processingVersion}`
    );

    const metadata: Record<string, string> = {
        [CardImageLabelKey.Source]: labels.source,
        [CardImageLabelKey.ProcessingVersion]: String(labels.processingVersion),
    };

    if (labels.sourceEtag != null) {
        Contract.assertTrue(printableAsciiPattern.test(labels.sourceEtag), `Source ETag must be printable ASCII, got '${labels.sourceEtag}'`);
        metadata[CardImageLabelKey.SourceEtag] = labels.sourceEtag;
    }

    return metadata;
}

/** The S3 metadata to upload with a card's main file. */
export function writeCardMainFileLabels(labels: ICardMainFileLabels): Record<string, string> {
    return {
        ...writeCardImageFileLabels(labels),
        [CardImageLabelKey.CardName]: encodeURIComponent(labels.cardName),
        [CardImageLabelKey.Orientation]: labels.orientation,
        [CardImageLabelKey.Pinned]: String(labels.pinned),
    };
}

/**
 * Reads the file labels from an image's S3 metadata, or returns `null` if they are missing or
 * malformed, as for a file uploaded by hand in the AWS console. Other metadata is ignored.
 */
export function readCardImageFileLabels(metadata: Record<string, string> | undefined): ICardImageFileLabels | null {
    const result = fileLabelsSchema.safeParse(lowerCaseKeys(metadata));
    return result.success ? toFileLabels(result.data) : null;
}

/** Reads a card's main-file labels from its S3 metadata, or returns `null` if any are missing or malformed. */
export function readCardMainFileLabels(metadata: Record<string, string> | undefined): ICardMainFileLabels | null {
    const result = mainFileLabelsSchema.safeParse(lowerCaseKeys(metadata));
    if (!result.success) {
        return null;
    }

    return {
        ...toFileLabels(result.data),
        cardName: result.data[CardImageLabelKey.CardName],
        orientation: result.data[CardImageLabelKey.Orientation],
        pinned: result.data[CardImageLabelKey.Pinned],
    };
}

function toFileLabels(data: z.infer<typeof fileLabelsSchema>): ICardImageFileLabels {
    const labels: ICardImageFileLabels = {
        source: data[CardImageLabelKey.Source],
        processingVersion: data[CardImageLabelKey.ProcessingVersion],
    };

    if (data[CardImageLabelKey.SourceEtag] != null) {
        labels.sourceEtag = data[CardImageLabelKey.SourceEtag];
    }

    return labels;
}

/** S3 returns metadata keys in lower case, but other stores (and hand-written fakes) may not. */
function lowerCaseKeys(metadata: Record<string, string> | undefined): Record<string, string> {
    return Object.fromEntries(Object.entries(metadata ?? {}).map(([key, value]) => [key.toLowerCase(), value]));
}

function isUriDecodable(value: string): boolean {
    try {
        decodeURIComponent(value);
        return true;
    } catch {
        return false;
    }
}

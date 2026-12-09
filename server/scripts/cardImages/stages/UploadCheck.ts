import { CardImageSource, readCardImageFileLabels } from '../../../utils/cardImages/CardImageLabels';
import { cardImageContentType } from '../CardImagesOptions';
import type { IStoredObjectHead } from '../storage/ICardImageStore';
import type { ILayoutItem, IProcessedFile } from './ImageLayout';

/** What check-exists found for a processed image, and so what upload does with it. */
export enum UploadCheckStatus {

    /** S3 has the same bytes, headers and labels. Nothing to do. */
    UpToDate = 'upToDate',

    /** S3 has no object at the key. Upload it. */
    New = 'new',

    /** S3 has different bytes, or a multipart upload whose bytes can't be compared. Upload it. */
    Changed = 'changed',

    /** S3 has the same bytes but other headers or labels. Copy the object onto itself with the right ones. */
    HeadersChanged = 'headersChanged',

    /** The local file or S3 couldn't be read. Nothing is written for the file, nor for its card's or token's main file. */
    CheckFailed = 'checkFailed',

    /** The card or token is pinned, and the run neither names it with `--cards` nor pins it with `--pin`. None of its files are written. */
    Pinned = 'pinned',

    /** An English copy would replace an image from FFG or one made by hand. Left alone. */
    KeptLocalized = 'keptLocalized',
}

/** The statuses upload writes. */
export const statusesToWrite: ReadonlySet<UploadCheckStatus> = new Set([UploadCheckStatus.New, UploadCheckStatus.Changed, UploadCheckStatus.HeadersChanged]);

/** A processed image, what check-exists found for it, and what to write. */
export interface IUploadJob {
    file: IProcessedFile;
    item: ILayoutItem;
    isMainFile: boolean;
    status: UploadCheckStatus;
    cacheControl: string;

    /** The labels to write with it, as S3 metadata. */
    metadata: Record<string, string>;

    /** Why the check failed, or what it found, for the log. */
    detail?: string;
}

/**
 * Compares a processed image with S3's object, as the Python script does, but also comparing labels
 * and Content-Type. Bytes come first: any difference in them uploads the file whole, never just new
 * headers.
 * @param localMd5 The local file's MD5, in hex.
 */
export function classifyUpload(head: IStoredObjectHead | null, localMd5: string, cacheControl: string, metadata: Record<string, string>): UploadCheckStatus {
    if (!head) {
        return UploadCheckStatus.New;
    }

    const remoteMd5 = singlePartMd5(head.etag);
    if (remoteMd5 !== localMd5) {
        return UploadCheckStatus.Changed;
    }

    if (head.cacheControl !== cacheControl || head.contentType !== cardImageContentType || !sameMetadata(head.metadata, metadata)) {
        return UploadCheckStatus.HeadersChanged;
    }

    return UploadCheckStatus.UpToDate;
}

/**
 * The locale-file rule: may an English copy replace a localized image already in S3? Only if that
 * image is an English copy itself: labelled as one, or, for a file uploaded before labels existed,
 * byte-identical to the English image beside it. An image from FFG, or one corrected by hand, is
 * never replaced by an English copy, even when FFG's index failed partway and seems to lack it.
 * @param englishHead S3's English image of the same card, format and size, if there is one.
 */
export function mayEnglishCopyReplace(head: IStoredObjectHead, englishHead: IStoredObjectHead | null): boolean {
    const labels = readCardImageFileLabels(head.metadata);
    if (labels) {
        return labels.source === CardImageSource.EnglishCopy;
    }

    const md5 = singlePartMd5(head.etag);
    return md5 !== null && englishHead !== null && md5 === singlePartMd5(englishHead.etag);
}

/** The MD5 an ETag carries, or `null` for a multipart upload's ETag (`"<hash>-<parts>"`), which isn't one. */
function singlePartMd5(etag: string): string | null {
    const unquoted = etag.replace(/"/g, '');
    return unquoted.includes('-') ? null : unquoted;
}

function sameMetadata(actual: Record<string, string>, expected: Record<string, string>): boolean {
    const actualEntries = Object.entries(actual).map(([key, value]) => [key.toLowerCase(), value]);
    const expectedEntries = Object.entries(expected).map(([key, value]) => [key.toLowerCase(), value]);
    if (actualEntries.length !== expectedEntries.length) {
        return false;
    }

    const actualByKey = new Map(actualEntries.map(([key, value]) => [key, value]));
    return expectedEntries.every(([key, value]) => actualByKey.get(key) === value);
}

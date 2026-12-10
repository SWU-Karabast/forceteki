import type { ISourceResponse } from './SourceHttp';

/** An image downloaded from swudb or FFG. */
export interface IDownloadedImage {
    url: string;
    bytes: Buffer;

    /** The source's version of the image, for a later conditional request and the file's labels. */
    etag?: string;
    lastModified?: string;
}

export enum SourceImageOutcome {
    Downloaded = 'downloaded',

    /** The image matches the ETag sent with the request. */
    NotModified = 'notModified',
    NotFound = 'notFound',
}

/** What a request for an image found. Only a downloaded image has `image`. */
export type SourceImageResult =
  | { outcome: SourceImageOutcome.Downloaded; image: IDownloadedImage }
  | { outcome: SourceImageOutcome.NotModified | SourceImageOutcome.NotFound; image?: never };

/**
 * An answer that is neither an image, "not modified" nor "not found", such as a 403 from Cloudflare
 * or an HTML page served with status 200. It is an error rather than a missing image, so a blocked
 * or broken source can't look like a card that hasn't been revealed.
 */
export class SourceImageError extends Error {
    public readonly url: string;
    public readonly status: number;

    public constructor(url: string, status: number, detail: string) {
        super(`${url} ${detail}`);
        this.name = 'SourceImageError';
        this.url = url;
        this.status = status;
    }
}

const notFoundStatuses = new Set([404, 410]);
const notModifiedStatus = 304;

/** Interprets the answer to an image request. */
export function readImageResponse(response: ISourceResponse): SourceImageResult {
    if (notFoundStatuses.has(response.status)) {
        return { outcome: SourceImageOutcome.NotFound };
    }

    if (response.status === notModifiedStatus) {
        return { outcome: SourceImageOutcome.NotModified };
    }

    if (response.status !== 200) {
        throw new SourceImageError(response.url, response.status, `answered HTTP ${response.status}`);
    }

    if (response.contentType && !response.contentType.toLowerCase().startsWith('image/')) {
        throw new SourceImageError(response.url, response.status, `answered with ${response.contentType} instead of an image`);
    }

    if (response.body.length === 0) {
        throw new SourceImageError(response.url, response.status, 'answered with an empty image');
    }

    return {
        outcome: SourceImageOutcome.Downloaded,
        image: { url: response.url, bytes: response.body, etag: response.etag, lastModified: response.lastModified },
    };
}

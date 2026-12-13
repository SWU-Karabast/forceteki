/**
 * The S3 operations the card-image tool uses, so its logic can run against an in-memory store in
 * specs, S3Mock locally, and S3 in the trial and in production.
 *
 * There is deliberately no delete: the tool never removes images, and the workflow's AWS role
 * can't either. Labels (see `CardImageLabels.ts`) travel as object metadata.
 */

/** An object as a listing describes it. */
export interface IStoredObjectSummary {
    key: string;

    /** The object's ETag, with its quotes, as S3 returns it: `"<md5>"`, or `"<hash>-<parts>"` for a multipart upload. */
    etag: string;
    size: number;
    lastModified: Date;
}

/** An object's headers, as a HEAD request returns them. */
export interface IStoredObjectHead extends IStoredObjectSummary {
    contentType?: string;
    cacheControl?: string;

    /** User metadata, keyed without the `x-amz-meta-` prefix. S3 returns keys in lower case. */
    metadata: Record<string, string>;
    versionId?: string;
}

export interface IStoredObject {
    head: IStoredObjectHead;
    body: Buffer;
}

/** One version of an object, from a version listing of a versioned bucket. */
export interface IStoredObjectVersion {
    key: string;
    versionId: string;
    lastModified: Date;

    /** Absent on a delete marker. */
    etag?: string;
    isLatest: boolean;
    isDeleteMarker: boolean;
}

export interface IPutObjectOptions {
    contentType: string;
    cacheControl: string;

    /** The labels and any other metadata. Replaces whatever the object had. */
    metadata: Record<string, string>;

    /** Only write if the object's current ETag is this one. */
    ifMatch?: string;

    /** `*`: only write if no object exists at the key. */
    ifNoneMatch?: '*';
}

export interface ICopyObjectOptions {
    contentType: string;
    cacheControl: string;

    /**
     * The copy's metadata. A copy replaces all of it, so every label the copy should keep must be
     * sent again: anything left out is dropped.
     */
    metadata: Record<string, string>;

    /** Copy this version of the source rather than the current one. */
    sourceVersionId?: string;
}

export interface IWriteResult {
    etag: string;
    versionId?: string;
}

export interface ICardImageStore {
    readonly bucket: string;

    /** The object's headers, or `null` if there is no object at the key. */
    headAsync(key: string): Promise<IStoredObjectHead | null>;

    /** The object, or `null` if there is no object at the key. */
    getAsync(key: string): Promise<IStoredObject | null>;

    /** Writes an object. Throws {@link CardImageStorePreconditionFailedError} when a condition fails. */
    putAsync(key: string, body: Uint8Array, options: IPutObjectOptions): Promise<IWriteResult>;

    /**
     * Copies an object within the bucket, with new headers and metadata. Copying an object onto its
     * own key changes its headers without uploading it again.
     */
    copyAsync(sourceKey: string, destinationKey: string, options: ICopyObjectOptions): Promise<IWriteResult>;

    /** Every object whose key starts with the prefix, in key order, across all pages. */
    listAsync(prefix: string): Promise<IStoredObjectSummary[]>;

    /** Every version of every object whose key starts with the prefix, newest first per key. Needs a versioned bucket. */
    listVersionsAsync(prefix: string): Promise<IStoredObjectVersion[]>;

    /** One version of an object, or `null` if it doesn't exist. */
    getVersionAsync(key: string, versionId: string): Promise<IStoredObject | null>;
}

/** A conditional write found the object not in the state the condition required. */
export class CardImageStorePreconditionFailedError extends Error {
    public readonly key: string;

    public constructor(key: string, detail: string) {
        super(`The write to ${key} was refused because its condition failed: ${detail}`);
        this.name = 'CardImageStorePreconditionFailedError';
        this.key = key;
    }
}

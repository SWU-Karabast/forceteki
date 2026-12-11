import { createHash } from 'node:crypto';
import type {
    ICardImageStore,
    ICopyObjectOptions,
    IPutObjectOptions,
    IStoredObject,
    IStoredObjectHead,
    IStoredObjectSummary,
    IStoredObjectVersion,
    IWriteResult
} from '../../../server/scripts/cardImages/storage/ICardImageStore';
import { CardImageStorePreconditionFailedError } from '../../../server/scripts/cardImages/storage/ICardImageStore';

interface IStoredVersion {
    versionId: string;
    body: Buffer;
    etag: string;
    contentType?: string;
    cacheControl?: string;
    metadata: Record<string, string>;
    lastModified: Date;
}

/** One call made to the store, for specs that count requests. */
export interface IStoreRequest {
    operation: 'head' | 'get' | 'put' | 'copy' | 'list' | 'listVersions' | 'getVersion';
    key: string;
}

export interface IInMemoryCardImageStoreOptions {
    bucket?: string;

    /** The time each write is stamped with. By default a clock that starts at a fixed time and moves on one second per write. */
    now?: () => Date;
}

/** Fields of an object seeded directly into the store, as if written by something other than the tool. */
export interface ISeededObject {
    contentType?: string;
    cacheControl?: string;
    metadata?: Record<string, string>;

    /** An ETag to report instead of the body's MD5, such as a multipart upload's `"<hash>-<parts>"`. */
    etag?: string;
    lastModified?: Date;
}

/**
 * An in-memory {@link ICardImageStore} that behaves like a versioned S3 bucket where the tool relies
 * on it: ETags are the quoted MD5 of the body, metadata keys are lower-cased, conditional writes are
 * refused when their condition fails, a copy replaces all metadata (dropping any label not sent
 * again), listings are in key order, and every write keeps the previous versions.
 */
export class InMemoryCardImageStore implements ICardImageStore {
    public readonly bucket: string;

    /** Every call made, in order. */
    public readonly requests: IStoreRequest[] = [];
    private readonly objects = new Map<string, IStoredVersion[]>();
    private readonly now: () => Date;
    private nextVersionNumber = 1;

    public constructor(options: IInMemoryCardImageStoreOptions = {}) {
        this.bucket = options.bucket ?? 'karabast-data-test';
        let clock = Date.UTC(2026, 0, 1);
        this.now = options.now ?? (() => new Date(clock += 1000));
    }

    /** Writes an object directly, without conditions or request logging, as an upload by hand would. */
    public seedObject(key: string, body: Uint8Array, seeded: ISeededObject = {}): void {
        this.addVersion(key, {
            body: Buffer.from(body),
            etag: seeded.etag ?? md5Etag(body),
            contentType: seeded.contentType,
            cacheControl: seeded.cacheControl,
            metadata: lowerCaseKeys(seeded.metadata ?? {}),
            lastModified: seeded.lastModified ?? this.now(),
        });
    }

    /** The keys of every object, sorted. */
    public get keys(): string[] {
        return Array.from(this.objects.keys()).sort();
    }

    public headAsync(key: string): Promise<IStoredObjectHead | null> {
        this.requests.push({ operation: 'head', key });
        const current = this.current(key);
        return Promise.resolve(current ? toHead(key, current) : null);
    }

    public getAsync(key: string): Promise<IStoredObject | null> {
        this.requests.push({ operation: 'get', key });
        const current = this.current(key);
        return Promise.resolve(current ? { head: toHead(key, current), body: Buffer.from(current.body) } : null);
    }

    public putAsync(key: string, body: Uint8Array, options: IPutObjectOptions): Promise<IWriteResult> {
        this.requests.push({ operation: 'put', key });
        const current = this.current(key);
        if (options.ifNoneMatch === '*' && current) {
            return Promise.reject(new CardImageStorePreconditionFailedError(key, 'an object already exists'));
        }
        if (options.ifMatch !== undefined && current?.etag !== options.ifMatch) {
            return Promise.reject(new CardImageStorePreconditionFailedError(key, current ? `its ETag is ${current.etag}` : 'there is no object'));
        }

        const version = this.addVersion(key, {
            body: Buffer.from(body),
            etag: md5Etag(body),
            contentType: options.contentType,
            cacheControl: options.cacheControl,
            metadata: lowerCaseKeys(options.metadata),
            lastModified: this.now(),
        });

        return Promise.resolve({ etag: version.etag, versionId: version.versionId });
    }

    public copyAsync(sourceKey: string, destinationKey: string, options: ICopyObjectOptions): Promise<IWriteResult> {
        this.requests.push({ operation: 'copy', key: destinationKey });
        const source = options.sourceVersionId
            ? this.objects.get(sourceKey)?.find((version) => version.versionId === options.sourceVersionId)
            : this.current(sourceKey);

        if (!source) {
            return Promise.reject(new Error(`NoSuchKey: ${sourceKey}${options.sourceVersionId ? ` version ${options.sourceVersionId}` : ''}`));
        }

        const version = this.addVersion(destinationKey, {
            body: Buffer.from(source.body),
            etag: md5Etag(source.body),
            contentType: options.contentType,
            cacheControl: options.cacheControl,
            metadata: lowerCaseKeys(options.metadata),
            lastModified: this.now(),
        });

        return Promise.resolve({ etag: version.etag, versionId: version.versionId });
    }

    public listAsync(prefix: string): Promise<IStoredObjectSummary[]> {
        this.requests.push({ operation: 'list', key: prefix });
        return Promise.resolve(this.keys
            .filter((key) => key.startsWith(prefix))
            .map((key) => {
                const current = this.current(key);
                return { key, etag: current.etag, size: current.body.length, lastModified: current.lastModified };
            }));
    }

    public listVersionsAsync(prefix: string): Promise<IStoredObjectVersion[]> {
        this.requests.push({ operation: 'listVersions', key: prefix });
        const versions: IStoredObjectVersion[] = [];
        for (const key of this.keys.filter((candidate) => candidate.startsWith(prefix))) {
            const history = this.objects.get(key);
            history.slice().reverse()
                .forEach((version, index) => versions.push({
                    key,
                    versionId: version.versionId,
                    lastModified: version.lastModified,
                    etag: version.etag,
                    isLatest: index === 0,
                    isDeleteMarker: false,
                }));
        }
        return Promise.resolve(versions);
    }

    public getVersionAsync(key: string, versionId: string): Promise<IStoredObject | null> {
        this.requests.push({ operation: 'getVersion', key });
        const version = this.objects.get(key)?.find((candidate) => candidate.versionId === versionId);
        return Promise.resolve(version ? { head: toHead(key, version), body: Buffer.from(version.body) } : null);
    }

    private current(key: string): IStoredVersion | undefined {
        const history = this.objects.get(key);
        return history?.[history.length - 1];
    }

    private addVersion(key: string, fields: Omit<IStoredVersion, 'versionId'>): IStoredVersion {
        const version: IStoredVersion = { ...fields, versionId: `v${this.nextVersionNumber++}` };
        const history = this.objects.get(key) ?? [];
        history.push(version);
        this.objects.set(key, history);
        return version;
    }
}

function toHead(key: string, version: IStoredVersion): IStoredObjectHead {
    return {
        key,
        etag: version.etag,
        size: version.body.length,
        lastModified: version.lastModified,
        contentType: version.contentType,
        cacheControl: version.cacheControl,
        metadata: { ...version.metadata },
        versionId: version.versionId,
    };
}

function md5Etag(body: Uint8Array): string {
    return `"${createHash('md5').update(body)
        .digest('hex')}"`;
}

function lowerCaseKeys(metadata: Record<string, string>): Record<string, string> {
    return Object.fromEntries(Object.entries(metadata).map(([key, value]) => [key.toLowerCase(), value]));
}

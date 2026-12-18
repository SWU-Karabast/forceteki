import type { S3ClientConfig } from '@aws-sdk/client-s3';
import {
    CopyObjectCommand,
    GetObjectCommand,
    HeadObjectCommand,
    ListObjectsV2Command,
    ListObjectVersionsCommand,
    PutObjectCommand,
    S3Client
} from '@aws-sdk/client-s3';
import type {
    ICardImageStore,
    ICopyObjectOptions,
    IPutObjectOptions,
    IStoredObject,
    IStoredObjectHead,
    IStoredObjectSummary,
    IStoredObjectVersion,
    IWriteResult
} from './ICardImageStore';
import { CardImageStorePreconditionFailedError } from './ICardImageStore';

/** Where the tool's S3 requests go. */
export interface IS3ConnectionOptions {

    /** An S3-compatible endpoint such as S3Mock. Requests to it are path-style and use placeholder credentials. */
    endpoint?: string;

    /** The AWS profile for real S3. Ignored with an endpoint. */
    awsProfile?: string;
    region?: string;
}

const defaultRegion = 'us-east-1';
const notFoundStatus = 404;
const preconditionFailedStatus = 412;
const conflictStatus = 409;

/** Credentials for a local S3, which accepts any. */
const localEndpointCredentials = { accessKeyId: 'local', secretAccessKey: 'local' };

export function createCardImageS3Client(options: IS3ConnectionOptions): S3Client {
    const config: S3ClientConfig = {
        region: options.region ?? process.env.AWS_REGION ?? defaultRegion,
        followRegionRedirects: true,
    };

    if (options.endpoint) {
        config.endpoint = options.endpoint;
        config.forcePathStyle = true;
        config.credentials = localEndpointCredentials;
    } else if (options.awsProfile) {
        config.profile = options.awsProfile;
    }

    return new S3Client(config);
}

/** {@link ICardImageStore} on S3, or on an S3-compatible endpoint such as S3Mock. */
export class S3CardImageStore implements ICardImageStore {
    public readonly bucket: string;
    private readonly client: S3Client;
    private readonly pageSize?: number;

    /**
     * @param pageSize Objects per listing request. S3's default (1,000) unless a spec needs to exercise paging.
     */
    public constructor(client: S3Client, bucket: string, pageSize?: number) {
        this.client = client;
        this.bucket = bucket;
        this.pageSize = pageSize;
    }

    public async headAsync(key: string): Promise<IStoredObjectHead | null> {
        try {
            const response = await this.client.send(new HeadObjectCommand({ Bucket: this.bucket, Key: key }));
            return {
                key,
                etag: response.ETag,
                size: response.ContentLength ?? 0,
                lastModified: response.LastModified,
                contentType: response.ContentType,
                cacheControl: response.CacheControl,
                metadata: response.Metadata ?? {},
                versionId: response.VersionId,
            };
        } catch (error) {
            if (hasStatus(error, notFoundStatus)) {
                return null;
            }
            throw error;
        }
    }

    public getAsync(key: string): Promise<IStoredObject | null> {
        return this.getObjectAsync(key);
    }

    public async putAsync(key: string, body: Uint8Array, options: IPutObjectOptions): Promise<IWriteResult> {
        try {
            const response = await this.client.send(new PutObjectCommand({
                Bucket: this.bucket,
                Key: key,
                Body: body,
                ContentType: options.contentType,
                CacheControl: options.cacheControl,
                Metadata: options.metadata,
                IfMatch: options.ifMatch,
                IfNoneMatch: options.ifNoneMatch,
            }));

            return { etag: response.ETag, versionId: response.VersionId };
        } catch (error) {
            // An If-Match on a key with no object is answered 404 rather than 412.
            const missingForIfMatch = options.ifMatch !== undefined && hasStatus(error, notFoundStatus);
            throw (missingForIfMatch ? new CardImageStorePreconditionFailedError(key, 'there is no object') : null) ?? preconditionFailure(error, key) ?? error;
        }
    }

    public async copyAsync(sourceKey: string, destinationKey: string, options: ICopyObjectOptions): Promise<IWriteResult> {
        const versionSuffix = options.sourceVersionId ? `?versionId=${encodeURIComponent(options.sourceVersionId)}` : '';
        const response = await this.client.send(new CopyObjectCommand({
            Bucket: this.bucket,
            Key: destinationKey,
            CopySource: `${this.bucket}/${encodeKeyForCopySource(sourceKey)}${versionSuffix}`,
            MetadataDirective: 'REPLACE',
            ContentType: options.contentType,
            CacheControl: options.cacheControl,
            Metadata: options.metadata,
        }));

        return { etag: response.CopyObjectResult?.ETag, versionId: response.VersionId };
    }

    public async listAsync(prefix: string): Promise<IStoredObjectSummary[]> {
        const objects: IStoredObjectSummary[] = [];
        let continuationToken: string | undefined;
        do {
            const response = await this.client.send(new ListObjectsV2Command({
                Bucket: this.bucket,
                Prefix: prefix,
                ContinuationToken: continuationToken,
                MaxKeys: this.pageSize,
            }));

            for (const object of response.Contents ?? []) {
                objects.push({ key: object.Key, etag: object.ETag, size: object.Size ?? 0, lastModified: object.LastModified });
            }

            continuationToken = response.IsTruncated ? response.NextContinuationToken : undefined;
        } while (continuationToken);

        return objects;
    }

    public async listVersionsAsync(prefix: string): Promise<IStoredObjectVersion[]> {
        const versions: IStoredObjectVersion[] = [];
        let keyMarker: string | undefined;
        let versionIdMarker: string | undefined;
        let truncated: boolean;
        do {
            const response = await this.client.send(new ListObjectVersionsCommand({
                Bucket: this.bucket,
                Prefix: prefix,
                KeyMarker: keyMarker,
                VersionIdMarker: versionIdMarker,
                MaxKeys: this.pageSize,
            }));

            for (const version of response.Versions ?? []) {
                versions.push({
                    key: version.Key,
                    versionId: version.VersionId,
                    lastModified: version.LastModified,
                    etag: version.ETag,
                    isLatest: version.IsLatest ?? false,
                    isDeleteMarker: false,
                });
            }

            for (const marker of response.DeleteMarkers ?? []) {
                versions.push({
                    key: marker.Key,
                    versionId: marker.VersionId,
                    lastModified: marker.LastModified,
                    isLatest: marker.IsLatest ?? false,
                    isDeleteMarker: true,
                });
            }

            truncated = response.IsTruncated ?? false;
            keyMarker = response.NextKeyMarker;
            versionIdMarker = response.NextVersionIdMarker;
        } while (truncated);

        return versions.sort((a, b) => (a.key === b.key ? b.lastModified.getTime() - a.lastModified.getTime() : a.key < b.key ? -1 : 1));
    }

    public getVersionAsync(key: string, versionId: string): Promise<IStoredObject | null> {
        return this.getObjectAsync(key, versionId);
    }

    private async getObjectAsync(key: string, versionId?: string): Promise<IStoredObject | null> {
        try {
            const response = await this.client.send(new GetObjectCommand({ Bucket: this.bucket, Key: key, VersionId: versionId }));
            const body = Buffer.from(await response.Body.transformToByteArray());
            return {
                body,
                head: {
                    key,
                    etag: response.ETag,
                    size: response.ContentLength ?? body.length,
                    lastModified: response.LastModified,
                    contentType: response.ContentType,
                    cacheControl: response.CacheControl,
                    metadata: response.Metadata ?? {},
                    versionId: response.VersionId,
                },
            };
        } catch (error) {
            if (hasStatus(error, notFoundStatus)) {
                return null;
            }
            throw error;
        }
    }
}

function hasStatus(error: unknown, status: number): boolean {
    return (error as { $metadata?: { httpStatusCode?: number } })?.$metadata?.httpStatusCode === status;
}

/** S3 answers a failed condition with 412, or 409 when a concurrent conditional write got there first. */
function preconditionFailure(error: unknown, key: string): CardImageStorePreconditionFailedError | null {
    if (hasStatus(error, preconditionFailedStatus) || hasStatus(error, conflictStatus)) {
        return new CardImageStorePreconditionFailedError(key, (error as Error).message);
    }
    return null;
}

/** A copy source is `bucket/key`, URL-encoded except for the key's slashes. */
function encodeKeyForCopySource(key: string): string {
    return encodeURIComponent(key).replace(/%2F/g, '/');
}

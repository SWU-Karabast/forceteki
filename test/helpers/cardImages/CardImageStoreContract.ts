import { createHash, randomUUID } from 'node:crypto';
import type { ICardImageStore } from '../../../server/scripts/cardImages/storage/ICardImageStore';
import { CardImageStorePreconditionFailedError } from '../../../server/scripts/cardImages/storage/ICardImageStore';

export interface ICardImageStoreContractOptions {

    /** Reasons to mark behaviours pending on a store that lacks them, keyed by the spec's name. */
    pending?: Record<string, string>;
}

/**
 * The behaviour the card-image tool relies on from its store, as specs. They run against the
 * in-memory store (with the non-game specs) and against S3Mock (`npm run test-card-images-s3`), so
 * the in-memory store the tool's own specs use is held to what S3 does.
 *
 * Each spec writes under a new random prefix, so a store shared between runs needs no cleaning.
 * @param getStore The store under test, created by the caller's `beforeEach` or `beforeAll`.
 */
export function describeCardImageStoreContract(getStore: () => ICardImageStore, options: ICardImageStoreContractOptions = {}): void {
    const writeOptions = { contentType: 'image/webp', cacheControl: 'public, max-age=60' };
    let prefix: string;

    beforeEach(function() {
        prefix = `contract-${randomUUID()}/`;
    });

    function contractIt(name: string, body: () => Promise<void>): void {
        const pendingReason = options.pending?.[name];
        it(name, async function() {
            if (pendingReason) {
                pending(pendingReason);
                return;
            }
            await body();
        });
    }

    function md5Etag(body: string): string {
        return `"${createHash('md5').update(body)
            .digest('hex')}"`;
    }

    contractIt('stores an object with its headers and lower-cased metadata', async function() {
        const store = getStore();
        const key = `${prefix}cards/IC27/en/standard/large/001.webp`;

        const written = await store.putAsync(key, Buffer.from('first'), { ...writeOptions, metadata: { 'Source-Etag': '"abc"', status: 'preview' } });
        const head = await store.headAsync(key);
        const object = await store.getAsync(key);

        expect(written.etag).toBe(md5Etag('first'));
        expect(head).toEqual(jasmine.objectContaining({
            key,
            etag: md5Etag('first'),
            size: 5,
            contentType: 'image/webp',
            cacheControl: 'public, max-age=60',
            metadata: { 'source-etag': '"abc"', status: 'preview' },
        }));
        expect(head.lastModified).toBeInstanceOf(Date);
        expect(object.body.toString()).toBe('first');
        expect(object.head.etag).toBe(md5Etag('first'));
    });

    contractIt('finds no object at a key never written', async function() {
        const store = getStore();

        expect(await store.headAsync(`${prefix}missing.webp`)).toBeNull();
        expect(await store.getAsync(`${prefix}missing.webp`)).toBeNull();
    });

    contractIt('writes with If-None-Match only when there is no object', async function() {
        const store = getStore();
        const key = `${prefix}index.json`;

        await store.putAsync(key, Buffer.from('first'), { ...writeOptions, metadata: {}, ifNoneMatch: '*' });
        await expectAsync(store.putAsync(key, Buffer.from('second'), { ...writeOptions, metadata: {}, ifNoneMatch: '*' }))
            .toBeRejectedWithError(CardImageStorePreconditionFailedError);

        expect((await store.getAsync(key)).body.toString()).toBe('first');
    });

    contractIt('writes with If-Match only over the object with that ETag', async function() {
        const store = getStore();
        const key = `${prefix}index.json`;
        const first = await store.putAsync(key, Buffer.from('first'), { ...writeOptions, metadata: {} });

        await store.putAsync(key, Buffer.from('second'), { ...writeOptions, metadata: {}, ifMatch: first.etag });
        await expectAsync(store.putAsync(key, Buffer.from('third'), { ...writeOptions, metadata: {}, ifMatch: first.etag }))
            .toBeRejectedWithError(CardImageStorePreconditionFailedError);

        expect((await store.getAsync(key)).body.toString()).toBe('second');
    });

    contractIt('refuses an If-Match write where there is no object', async function() {
        const store = getStore();

        await expectAsync(store.putAsync(`${prefix}index.json`, Buffer.from('first'), { ...writeOptions, metadata: {}, ifMatch: md5Etag('anything') }))
            .toBeRejectedWithError(CardImageStorePreconditionFailedError);
        expect(await store.headAsync(`${prefix}index.json`)).toBeNull();
    });

    contractIt('replaces every header and label when an object is copied onto itself', async function() {
        const store = getStore();
        const key = `${prefix}001.webp`;
        await store.putAsync(key, Buffer.from('image'), { ...writeOptions, metadata: { status: 'preview', pinned: 'true' } });

        await store.copyAsync(key, key, { contentType: 'image/webp', cacheControl: 'public, max-age=31536000', metadata: { status: 'released' } });

        const object = await store.getAsync(key);
        expect(object.body.toString()).toBe('image');
        expect(object.head.etag).toBe(md5Etag('image'));
        expect(object.head.cacheControl).toBe('public, max-age=31536000');
        expect(object.head.metadata).toEqual({ status: 'released' });
    });

    contractIt('copies one object to another key', async function() {
        const store = getStore();
        await store.putAsync(`${prefix}en/001.webp`, Buffer.from('english'), { ...writeOptions, metadata: { locale: 'en' } });

        await store.copyAsync(`${prefix}en/001.webp`, `${prefix}fr/001.webp`, { ...writeOptions, metadata: { locale: 'fr', fallback: 'en' } });

        const copy = await store.getAsync(`${prefix}fr/001.webp`);
        expect(copy.body.toString()).toBe('english');
        expect(copy.head.metadata).toEqual({ locale: 'fr', fallback: 'en' });
    });

    contractIt('lists the objects under a prefix in key order', async function() {
        const store = getStore();
        for (const name of ['b/2.webp', 'a/1.webp', 'b/1.webp', 'c.webp', 'a/3.webp']) {
            await store.putAsync(`${prefix}${name}`, Buffer.from(name), { ...writeOptions, metadata: {} });
        }

        const all = await store.listAsync(prefix);
        const underB = await store.listAsync(`${prefix}b/`);

        expect(all.map((object) => object.key.slice(prefix.length))).toEqual(['a/1.webp', 'a/3.webp', 'b/1.webp', 'b/2.webp', 'c.webp']);
        expect(all[0]).toEqual(jasmine.objectContaining({ etag: md5Etag('a/1.webp'), size: 8 }));
        expect(underB.map((object) => object.key.slice(prefix.length))).toEqual(['b/1.webp', 'b/2.webp']);
    });

    contractIt('keeps every version of an object, newest first', async function() {
        const store = getStore();
        const key = `${prefix}001.webp`;
        const first = await store.putAsync(key, Buffer.from('first'), { ...writeOptions, metadata: { status: 'preview' } });
        const second = await store.putAsync(key, Buffer.from('second'), { ...writeOptions, metadata: { status: 'preview' } });
        await store.putAsync(`${prefix}002.webp`, Buffer.from('other'), { ...writeOptions, metadata: {} });

        const versions = await store.listVersionsAsync(key);

        expect(versions.map((version) => [version.versionId, version.isLatest, version.etag])).toEqual([
            [second.versionId, true, md5Etag('second')],
            [first.versionId, false, md5Etag('first')],
        ]);
        expect((await store.getVersionAsync(key, first.versionId)).body.toString()).toBe('first');
    });

    contractIt('restores an earlier version by copying it over the current one', async function() {
        const store = getStore();
        const key = `${prefix}001.webp`;
        const first = await store.putAsync(key, Buffer.from('first'), { ...writeOptions, metadata: { status: 'preview' } });
        await store.putAsync(key, Buffer.from('second'), { ...writeOptions, metadata: { status: 'preview' } });

        await store.copyAsync(key, key, { ...writeOptions, metadata: { status: 'preview', restored: 'true' }, sourceVersionId: first.versionId });

        const object = await store.getAsync(key);
        expect(object.body.toString()).toBe('first');
        expect(object.head.metadata).toEqual({ status: 'preview', restored: 'true' });
        expect((await store.listVersionsAsync(key)).length).toBe(3);
    });
}

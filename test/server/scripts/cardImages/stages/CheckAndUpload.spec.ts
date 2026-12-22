import { CardImageLabelKey, CardImageSource, writeCardImageFileLabels } from '../../../../../server/utils/cardImages/CardImageLabels';
import { CardImageCacheControl, CardImagesExitCode } from '../../../../../server/scripts/cardImages/CardImagesOptions';
import type { ICardImageStore } from '../../../../../server/scripts/cardImages/storage/ICardImageStore';
import { cardPngAsync, StageTestBed } from './StageTestBed';

describe('Card images run: check-exists and upload stages', function() {
    const mainKey = 'cards/SKY/en/standard/large/040.webp';
    const frenchKey = 'cards/SKY/fr/standard/large/040.webp';
    const cardKeys = ['en', 'fr'].flatMap((locale) => ['standard/large', 'standard/small', 'truncated/large', 'truncated/small']
        .map((folder) => `cards/SKY/${locale}/${folder}/040.webp`));

    let bed: StageTestBed;
    let luke: Buffer;
    let lukeImproved: Buffer;

    beforeAll(async function() {
        [luke, lukeImproved] = await Promise.all([cardPngAsync(1), cardPngAsync(2)]);
    });

    beforeEach(async function() {
        bed = await StageTestBed.createAsync();
        bed.serveSwudbSets({ code: 'SKY', cardCount: 267 });
        bed.serveSwudbSetInfo({ setCode: 'SKY', printings: [{ number: 40, name: 'Luke Skywalker' }] });
        bed.serveSwudbImage('/cards/SKY/040.png', luke, '"luke-1"');
    });

    afterEach(async function() {
        await bed.disposeAsync();
    });

    /** Runs SKY card 40 through every stage in English and French. FFG has no French images, so French gets English copies. */
    function runCardAsync(...argv: string[]): Promise<CardImagesExitCode> {
        return bed.runAsync('--set', 'SKY', '--locales', 'en,fr', '--cards', '40', ...argv);
    }

    /** Writes over an object as an upload by hand would, keeping what isn't given. */
    async function reseedAsync(key: string, changes: { etag?: string; cacheControl?: string; metadata?: Record<string, string>; body?: Buffer }): Promise<void> {
        const current = await bed.store.getAsync(key);
        bed.store.seedObject(key, changes.body ?? current.body, {
            contentType: current.head.contentType,
            cacheControl: changes.cacheControl ?? current.head.cacheControl,
            metadata: changes.metadata ?? current.head.metadata,
            etag: changes.etag,
        });
    }

    function writesSince(count: number): { operation: string; key: string }[] {
        return bed.store.requests.filter((request) => request.operation === 'put' || request.operation === 'copy').slice(count);
    }

    /** A store that fails the given operations on the given keys. */
    function failingStore(failures: { head?: string; put?: string }): ICardImageStore {
        const inner = bed.store;
        return {
            bucket: inner.bucket,
            headAsync: (key) => (key === failures.head ? Promise.reject(new Error('SlowDown')) : inner.headAsync(key)),
            getAsync: (key) => inner.getAsync(key),
            putAsync: (key, body, options) => (key === failures.put ? Promise.reject(new Error('InternalError')) : inner.putAsync(key, body, options)),
            copyAsync: (source, destination, options) => inner.copyAsync(source, destination, options),
            listAsync: (prefix) => inner.listAsync(prefix),
            listVersionsAsync: (prefix) => inner.listVersionsAsync(prefix),
            getVersionAsync: (key, versionId) => inner.getVersionAsync(key, versionId),
        };
    }

    describe('a first upload', function() {
        it('#15 #17 uploads every file as new, with image/webp, the preview Cache-Control and its labels', async function() {
            const exitCode = await runCardAsync();

            expect(exitCode).toBe(CardImagesExitCode.Success);
            expect(bed.writtenKeys.sort()).toEqual([...cardKeys].sort());

            const main = await bed.store.headAsync(mainKey);
            expect(main.contentType).toBe('image/webp');
            expect(main.cacheControl).toBe(CardImageCacheControl.Preview);
            expect(main.metadata).toEqual({
                [CardImageLabelKey.Source]: CardImageSource.Swudb,
                [CardImageLabelKey.SourceEtag]: '"luke-1"',
                [CardImageLabelKey.ProcessingVersion]: '1',
                [CardImageLabelKey.CardName]: 'Luke%20Skywalker',
                [CardImageLabelKey.Orientation]: 'portrait',
                [CardImageLabelKey.Pinned]: 'false',
            });
            expect(await bed.metadataOf(frenchKey)).toEqual({
                [CardImageLabelKey.Source]: CardImageSource.EnglishCopy,
                [CardImageLabelKey.SourceEtag]: '"luke-1"',
                [CardImageLabelKey.ProcessingVersion]: '1',
            });
            expect(bed.log).toMatch(/TOTAL\s+0\s+8\s+0\s+8/);
        });

        it('uploads each card\'s main file after all its other files', async function() {
            await runCardAsync();

            expect(bed.writtenKeys[bed.writtenKeys.length - 1]).toBe(mainKey);
        });

        it('#17 gives a released set\'s images the one-year Cache-Control', async function() {
            bed.serveSwudbImage('/cards/IC27/040.png', luke);

            await bed.runAsync('--set', 'IC27', '--locales', 'en', '--cards', '40', '--discovery', 'probe');

            expect((await bed.store.headAsync('cards/IC27/en/standard/large/040.webp')).cacheControl).toBe(CardImageCacheControl.Released);
        });

        it('#22 gets the store, checking the AWS credentials, before any download, and not at all for a run that never uses S3', async function() {
            await runCardAsync();
            expect(bed.requestsBeforeStore).toBe(0);

            await runCardAsync('--to', 'fallback');
            expect(bed.requestsBeforeStore).toBeNull();
        });

        it('#23 writes nothing in a dry run', async function() {
            const exitCode = await runCardAsync('--dry-run');

            expect(exitCode).toBe(CardImagesExitCode.Success);
            expect(bed.writtenKeys).toEqual([]);
            expect(bed.log).toContain('Dry run: would write 8 files (8 new + 0 changed + 0 header-only); nothing written');
        });

        it('#20 checks what exists first when run from upload', async function() {
            await runCardAsync('--to', 'fallback');

            await runCardAsync('--from', 'upload');

            expect(bed.log).toContain('Check S3 (set=SKY, locales=en,fr)');
            expect(bed.writtenKeys.length).toBe(8);
        });
    });

    describe('a later run', function() {
        beforeEach(async function() {
            await runCardAsync();
        });

        it('#15 leaves files that are up to date alone', async function() {
            const writes = bed.writtenKeys.length;

            await runCardAsync();

            expect(writesSince(writes)).toEqual([]);
            expect(bed.log).toMatch(/TOTAL\s+8\s+0\s+0\s+8/);
            expect(bed.log).toContain('Nothing to upload');
        });

        it('#15 uploads a changed image whole, and refreshes its English copies', async function() {
            bed.serveSwudbImage('/cards/SKY/040.png', lukeImproved, '"luke-2"');
            const writes = bed.writtenKeys.length;

            await runCardAsync('--overwrite-downloads');

            expect(writesSince(writes).every((write) => write.operation === 'put')).toBeTrue();
            expect(writesSince(writes).map((write) => write.key)
                .sort()).toEqual([...cardKeys].sort());
            expect((await bed.metadataOf(frenchKey))[CardImageLabelKey.SourceEtag]).toBe('"luke-2"');
        });

        it('#15 uploads again a file whose ETag is a multipart one, since it can\'t be compared', async function() {
            await reseedAsync(mainKey, { etag: '"0123456789abcdef-2"' });
            const writes = bed.writtenKeys.length;

            await runCardAsync();

            expect(writesSince(writes)).toEqual([{ operation: 'put', key: mainKey }]);
        });

        it('#16 copies a file whose Cache-Control differs onto itself, sending its labels again', async function() {
            const labels = await bed.metadataOf(mainKey);
            await reseedAsync(mainKey, { cacheControl: 'public, max-age=60' });
            const writes = bed.writtenKeys.length;

            await runCardAsync();

            expect(writesSince(writes)).toEqual([{ operation: 'copy', key: mainKey }]);
            expect((await bed.store.headAsync(mainKey)).cacheControl).toBe(CardImageCacheControl.Preview);
            expect(await bed.metadataOf(mainKey)).toEqual(labels);
        });

        it('copies a file whose labels are missing, as after an upload by hand of the same image', async function() {
            const labels = await bed.metadataOf(mainKey);
            await reseedAsync(mainKey, { metadata: {} });
            const writes = bed.writtenKeys.length;

            await runCardAsync();

            expect(writesSince(writes)).toEqual([{ operation: 'copy', key: mainKey }]);
            expect(await bed.metadataOf(mainKey)).toEqual(labels);
        });

        it('labels a download replaced by hand as a manual correction, keeping the card\'s name', async function() {
            await bed.writeLocalAsync('downloaded/SKY/en/040.png', lukeImproved);

            await runCardAsync('--from', 'resize');

            const labels = await bed.metadataOf(mainKey);
            expect(labels[CardImageLabelKey.Source]).toBe(CardImageSource.Manual);
            expect(labels[CardImageLabelKey.SourceEtag]).toBeUndefined();
            expect(labels[CardImageLabelKey.CardName]).toBe('Luke%20Skywalker');
        });

        it('keeps the name already in S3 when probing finds the card without one', async function() {
            bed.serveSwudbImage('/cards/SKY/040.png', lukeImproved);

            await runCardAsync('--discovery', 'probe', '--overwrite-downloads');

            expect((await bed.metadataOf(mainKey))[CardImageLabelKey.CardName]).toBe('Luke%20Skywalker');
        });
    });

    describe('when S3 fails', function() {
        it('holds back a card\'s main file when another of its files fails to upload, and carries on', async function() {
            bed.storeOverride = failingStore({ put: 'cards/SKY/fr/standard/small/040.webp' });

            const exitCode = await runCardAsync();

            expect(exitCode).toBe(CardImagesExitCode.Success);
            expect(bed.writtenKeys).not.toContain(mainKey);
            expect(bed.writtenKeys.length).toBe(6);
            expect(bed.log).toContain('Upload failed: cards/SKY/fr/standard/small/040.webp: InternalError');
            expect(bed.log).toContain('Main file held back for card(s) 40');
        });

        it('holds back a card\'s main file when one of its files can\'t be checked', async function() {
            bed.storeOverride = failingStore({ head: frenchKey });

            await runCardAsync();

            expect(bed.writtenKeys).not.toContain(mainKey);
            expect(bed.writtenKeys).not.toContain(frenchKey);
            expect(bed.log).toContain(`Couldn't check ${frenchKey}: SlowDown`);
        });
    });

    describe('pinned cards', function() {
        beforeEach(async function() {
            await runCardAsync('--pin');
            bed.serveSwudbImage('/cards/SKY/040.png', lukeImproved, '"luke-2"');
        });

        it('pins the cards named by --cards in the same upload as their images', async function() {
            expect((await bed.metadataOf(mainKey))[CardImageLabelKey.Pinned]).toBe('true');
        });

        it('leaves every file of a pinned card alone in a run that doesn\'t name it', async function() {
            const writes = bed.writtenKeys.length;

            await bed.runAsync('--set', 'SKY', '--locales', 'en,fr', '--overwrite-downloads');

            expect(writesSince(writes)).toEqual([]);
            expect(bed.log).toContain('Pinned, so left alone: 40. Name a card with --cards to update it anyway.');
        });

        it('updates a pinned card that --cards names, keeping its pin', async function() {
            await runCardAsync('--overwrite-downloads');

            const labels = await bed.metadataOf(mainKey);
            expect(labels[CardImageLabelKey.SourceEtag]).toBe('"luke-2"');
            expect(labels[CardImageLabelKey.Pinned]).toBe('true');
        });
    });

    describe('English copies and localized images', function() {
        it('never replaces an image labelled as FFG\'s with an English copy', async function() {
            bed.store.seedObject(frenchKey, Buffer.from('FFG\'s French image'), { metadata: writeCardImageFileLabels({ source: CardImageSource.Ffg, processingVersion: 1 }) });

            await runCardAsync();

            expect(bed.writtenKeys).not.toContain(frenchKey);
            expect(bed.log).toContain('1 localized image(s) kept rather than replaced with English copies');
        });

        it('replaces an unlabelled localized image only if it is the same as the English image beside it', async function() {
            const frenchSmallKey = 'cards/SKY/fr/standard/small/040.webp';
            bed.store.seedObject(mainKey, Buffer.from('old English'));
            bed.store.seedObject(frenchKey, Buffer.from('old English'));
            bed.store.seedObject('cards/SKY/en/standard/small/040.webp', Buffer.from('old English, small'));
            bed.store.seedObject(frenchSmallKey, Buffer.from('a French image from before labels'));

            await runCardAsync();

            expect(bed.writtenKeys).toContain(frenchKey);
            expect(bed.writtenKeys).not.toContain(frenchSmallKey);
        });
    });
});

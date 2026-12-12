import { CardImageLocale } from '../../../../../server/utils/cardImages/CardImageKeys';
import { CardImageLabelKey, CardImageSource } from '../../../../../server/utils/cardImages/CardImageLabels';
import { CardImagesExitCode } from '../../../../../server/scripts/cardImages/CardImagesOptions';
import { cardPngAsync, StageTestBed, swudbImageRoot } from './StageTestBed';

describe('Card images run: tokens', function() {
    const ffgArt = (tokenId: string, locale: string) => `https://cdn.ffg.test/tokens/${tokenId}-${locale}.png`;
    const mainKey = 'cards/_tokens/en/standard/1234.webp';

    let bed: StageTestBed;
    let shield: Buffer;
    let experience: Buffer;
    let frenchShield: Buffer;

    beforeAll(async function() {
        [shield, experience, frenchShield] = await Promise.all([cardPngAsync(11), cardPngAsync(12), cardPngAsync(13)]);
    });

    beforeEach(async function() {
        bed = await StageTestBed.createAsync();
    });

    afterEach(async function() {
        await bed.disposeAsync();
    });

    it('#12 uploads each token under its numeric id in cards/_tokens, with English copies where FFG has none', async function() {
        bed.serveSwudbImage('/cards/TSKY/T01.png', shield, '"shield-1"');
        bed.serveSwudbImage('/cards/TSKY/T02.png', experience);
        bed.serveFfgToken('1234', CardImageLocale.French, ffgArt('1234', 'fr'));
        bed.serveImage(ffgArt('1234', 'fr'), frenchShield);
        bed.serveFfgToken('5678', CardImageLocale.French, null);

        const exitCode = await bed.runAsync('--set', 'SKY', '--tokens', 'T01=1234,T02=5678', '--locales', 'en,fr');

        expect(exitCode).toBe(CardImagesExitCode.Success);
        expect(bed.writtenKeys.sort()).toEqual(['en', 'fr'].flatMap((locale) => ['1234', '5678']
            .flatMap((tokenId) => ['standard', 'truncated'].map((format) => `cards/_tokens/${locale}/${format}/${tokenId}.webp`)))
            .sort());
        expect(bed.log).toContain('fr: 1 downloaded, 0 already here, 1 not on FFG yet');

        expect((await bed.metadataOf('cards/_tokens/fr/standard/1234.webp'))[CardImageLabelKey.Source]).toBe(CardImageSource.Ffg);
        expect((await bed.metadataOf('cards/_tokens/fr/truncated/5678.webp'))[CardImageLabelKey.Source]).toBe(CardImageSource.EnglishCopy);
    });

    it('labels a token\'s English standard image as its main file, named by its swudb id, and uploads it last', async function() {
        bed.serveSwudbImage('/cards/TSKY/T01.png', shield, '"shield-1"');
        bed.serveFfgToken('1234', CardImageLocale.French, null);

        await bed.runAsync('--set', 'SKY', '--tokens', 'T01=1234', '--locales', 'en,fr');

        expect(await bed.metadataOf(mainKey)).toEqual({
            [CardImageLabelKey.Source]: CardImageSource.Swudb,
            [CardImageLabelKey.SourceEtag]: '"shield-1"',
            [CardImageLabelKey.ProcessingVersion]: '1',
            [CardImageLabelKey.CardName]: 'T01',
            [CardImageLabelKey.Orientation]: 'portrait',
            [CardImageLabelKey.Pinned]: 'false',
        });
        expect(await bed.metadataOf('cards/_tokens/fr/standard/1234.webp')).toEqual({
            [CardImageLabelKey.Source]: CardImageSource.EnglishCopy,
            [CardImageLabelKey.SourceEtag]: '"shield-1"',
            [CardImageLabelKey.ProcessingVersion]: '1',
        });
        expect(bed.writtenKeys[bed.writtenKeys.length - 1]).toBe(mainKey);
    });

    describe('pinned tokens', function() {
        beforeEach(async function() {
            bed.serveSwudbImage('/cards/TSKY/T01.png', shield);
            await bed.runAsync('--set', 'SKY', '--tokens', 'T01=1234', '--locales', 'en', '--pin');
            bed.serveSwudbImage('/cards/TSKY/T01.png', experience);
        });

        it('pins the tokens of a --pin run in the same upload as their images', async function() {
            expect((await bed.metadataOf(mainKey))[CardImageLabelKey.Pinned]).toBe('true');
        });

        it('leaves every file of a pinned token alone, though --tokens names it', async function() {
            const written = bed.writtenKeys.length;

            await bed.runAsync('--set', 'SKY', '--tokens', 'T01=1234', '--locales', 'en', '--overwrite-downloads');

            expect(bed.writtenKeys.length).toBe(written);
            expect(bed.log).toContain('Pinned, so left alone: 1234. Run with --pin to replace a pinned token anyway; it stays pinned.');
        });

        it('replaces a pinned token in a --pin run, keeping its pin', async function() {
            const before = (await bed.store.headAsync(mainKey)).etag;

            await bed.runAsync('--set', 'SKY', '--tokens', 'T01=1234', '--locales', 'en', '--overwrite-downloads', '--pin');

            expect((await bed.store.headAsync(mainKey)).etag).not.toBe(before);
            expect((await bed.metadataOf(mainKey))[CardImageLabelKey.Pinned]).toBe('true');
        });
    });

    it('finds a token kept with the set\'s cards, as IC27\'s are, after the token folder\'s paths', async function() {
        bed.serveSwudbImage('/cards/IC27/T01.png', shield);

        const exitCode = await bed.runAsync('--set', 'IC27', '--tokens', 'T01=4321', '--locales', 'en');

        expect(exitCode).toBe(CardImagesExitCode.Success);
        expect(bed.requestedUrls).toEqual([
            `${swudbImageRoot}/cards/TIC27/T01.png`,
            `${swudbImageRoot}/cards/TIC27/01.png`,
            `${swudbImageRoot}/cards/IC27/T01.png`,
        ]);
        expect(bed.writtenKeys).toContain('cards/_tokens/en/standard/4321.webp');
    });

    it('stops the run, naming the URLs it tried, when a token isn\'t on swudb', async function() {
        const exitCode = await bed.runAsync('--set', 'SKY', '--tokens', 'T09=999', '--locales', 'en');

        expect(exitCode).toBe(CardImagesExitCode.Failed);
        expect(bed.log).toContain('Token T09 (id 999) isn\'t on swudb. Tried:');
        expect(bed.log).toContain(`${swudbImageRoot}/cards/SKY/T09.png`);
        expect(bed.writtenKeys).toEqual([]);
    });

    describe('with --ffg-en-fallback', function() {
        beforeEach(function() {
            bed.serveFfgToken('999', CardImageLocale.English, ffgArt('999', 'en'));
            bed.serveImage(ffgArt('999', 'en'), shield);
        });

        it('#9 uses FFG\'s English image of a token swudb lacks, labelled as such', async function() {
            const exitCode = await bed.runAsync('--set', 'SKY', '--tokens', 'T09=999', '--locales', 'en', '--ffg-en-fallback');

            expect(exitCode).toBe(CardImagesExitCode.Success);
            expect(bed.log).toContain('FFG English fallback: token T09 (id 999)');
            expect((await bed.metadataOf('cards/_tokens/en/standard/999.webp'))[CardImageLabelKey.Source]).toBe(CardImageSource.FfgEnglish);
        });

        it('replaces FFG\'s image with swudb\'s once swudb has the token', async function() {
            await bed.runAsync('--set', 'SKY', '--tokens', 'T09=999', '--locales', 'en', '--ffg-en-fallback');
            bed.serveSwudbImage('/cards/TSKY/T09.png', experience);

            await bed.runAsync('--set', 'SKY', '--tokens', 'T09=999', '--locales', 'en', '--ffg-en-fallback');

            expect((await bed.metadataOf('cards/_tokens/en/standard/999.webp'))[CardImageLabelKey.Source]).toBe(CardImageSource.Swudb);
        });
    });

    it('handles only the tokens --tokens names, leaving other downloads in the folder alone', async function() {
        await bed.writeLocalAsync('downloaded/TSKY/en/9999.png', experience);
        bed.serveSwudbImage('/cards/TSKY/T01.png', shield);
        bed.serveFfgToken('1234', CardImageLocale.French, null);

        await bed.runAsync('--set', 'SKY', '--tokens', 'T01=1234', '--locales', 'en,fr');

        expect(bed.writtenKeys.filter((key) => key.includes('9999'))).toEqual([]);
        expect(await bed.readLocalAsync('processed/TSKY/fr/standard/9999.webp')).toBeNull();
        expect(bed.writtenKeys.length).toBe(4);
    });
});

import { CardImageLocale } from '../../../../../server/utils/cardImages/CardImageKeys';
import { CardImageSource } from '../../../../../server/utils/cardImages/CardImageLabels';
import { CardImagesExitCode } from '../../../../../server/scripts/cardImages/CardImagesOptions';
import type { ISourceRecord } from '../../../../../server/scripts/cardImages/stages/SourceRecord';
import { cardPngAsync, StageTestBed, swudbImageRoot } from './StageTestBed';

describe('Card images run: download stage', function() {
    let bed: StageTestBed;
    let luke: Buffer;
    let leia: Buffer;
    let han: Buffer;

    beforeAll(async function() {
        [luke, leia, han] = await Promise.all([cardPngAsync(1), cardPngAsync(2), cardPngAsync(3, true)]);
    });

    beforeEach(async function() {
        bed = await StageTestBed.createAsync();
    });

    afterEach(async function() {
        await bed.disposeAsync();
    });

    async function recordOf(relativePath: string): Promise<ISourceRecord> {
        const bytes = await bed.readLocalAsync(relativePath);
        return bytes ? JSON.parse(bytes.toString('utf8')) : null;
    }

    function imageRequests(): string[] {
        return bed.requestedUrls.filter((url) => url.startsWith(swudbImageRoot)).map((url) => url.slice(swudbImageRoot.length));
    }

    describe('English, from swudb\'s API', function() {
        beforeEach(function() {
            bed.serveSwudbSets({ code: 'SKY', cardCount: 267 }, { code: 'IC27', cardCount: 194 });
        });

        it('#1 downloads each listed card as NNN.png, with a record of its source, ETag and name', async function() {
            bed.serveSwudbSetInfo({ setCode: 'SKY', printings: [{ number: 40, name: 'Luke Skywalker' }, { number: 41, name: 'Leia Organa' }] });
            bed.serveSwudbImage('/cards/SKY/040.png', luke, '"luke-1"');
            bed.serveSwudbImage('/cards/SKY/041.png', leia);

            const exitCode = await bed.runAsync('--set', 'SKY', '--locales', 'en', '--to', 'download', '--cards', '40,41,42');

            expect(exitCode).toBe(CardImagesExitCode.Success);
            expect(await bed.readLocalAsync('downloaded/SKY/en/040.png')).toEqual(luke);
            expect(await bed.readLocalAsync('downloaded/SKY/en/041.png')).toEqual(leia);
            expect(await recordOf('downloaded/SKY/en/040.source.json')).toEqual(jasmine.objectContaining({
                source: CardImageSource.Swudb, url: `${swudbImageRoot}/cards/SKY/040.png`, etag: '"luke-1"', cardName: 'Luke Skywalker',
            }));
            expect(bed.log).toContain('en: 2 downloaded, 0 already here, 1 not on swudb yet');
        });

        it('#4 saves a leader\'s other face as NNN and its plain image as NNN-base', async function() {
            bed.serveSwudbSetInfo({ setCode: 'SKY', printings: [{ number: 3, name: 'Han Solo', back: true, frontLandscape: true }] });
            bed.serveSwudbImage('/cards/SKY/003.png', han);
            bed.serveSwudbImage('/cards/SKY/003-portrait.png', leia);

            await bed.runAsync('--set', 'SKY', '--locales', 'en', '--to', 'download', '--cards', '3');

            expect(await bed.readLocalAsync('downloaded/SKY/en/003-base.png')).toEqual(han);
            expect(await bed.readLocalAsync('downloaded/SKY/en/003.png')).toEqual(leia);
        });

        it('#5 saves a leader with two landscape faces as NNN-base and NNN-base2, never NNN', async function() {
            bed.serveSwudbSets({ code: 'TWI', cardCount: 257 });
            bed.serveSwudbSetInfo({ setCode: 'TWI', printings: [{ number: 17, name: 'Chancellor Palpatine', back: true, frontLandscape: true, backLandscape: true }] });
            bed.serveSwudbImage('/cards/TWI/017.png', han);
            bed.serveSwudbImage('/cards/TWI/017-portrait.png', luke);

            await bed.runAsync('--set', 'TWI', '--locales', 'en', '--to', 'download', '--cards', '17');

            expect(await bed.readLocalAsync('downloaded/TWI/en/017-base.png')).toEqual(han);
            expect(await bed.readLocalAsync('downloaded/TWI/en/017-base2.png')).toEqual(luke);
            expect(await bed.readLocalAsync('downloaded/TWI/en/017.png')).toBeNull();
        });

        it('holds back a card whose faces swudb shows differently from our config, downloads the rest, and exits 1', async function() {
            bed.serveSwudbSetInfo({ setCode: 'SKY', printings: [
                { number: 5, name: 'Twin Leader', back: true, frontLandscape: true, backLandscape: true },
                { number: 40, name: 'Luke Skywalker' },
            ] });
            bed.serveSwudbImage('/cards/SKY/005.png', han);
            bed.serveSwudbImage('/cards/SKY/005-portrait.png', han);
            bed.serveSwudbImage('/cards/SKY/040.png', luke);

            const exitCode = await bed.runAsync('--set', 'SKY', '--locales', 'en', '--to', 'download', '--cards', '5,40');

            expect(exitCode).toBe(CardImagesExitCode.Failed);
            expect(await bed.readLocalAsync('downloaded/SKY/en/040.png')).toEqual(luke);
            expect(await bed.readLocalAsync('downloaded/SKY/en/005-base.png')).toBeNull();
            expect(bed.log).toContain('1 problem(s) a person has to fix');
            expect(bed.log).toContain('SKY #5 (Twin Leader) has two landscape faces on swudb, but CardImageSetConfig doesn\'t list it');
        });

        it('fails a set whose card count swudb disagrees with, and still runs the other sets', async function() {
            bed.serveSwudbSets({ code: 'SKY', cardCount: 265 }, { code: 'IC27', cardCount: 194 });
            bed.serveSwudbSetInfo({ setCode: 'IC27', printings: [{ number: 40, name: 'Moff Gideon' }] });
            bed.serveSwudbImage('/cards/IC27/040.png', luke);

            const exitCode = await bed.runAsync('--set', 'SKY,IC27', '--locales', 'en', '--to', 'download', '--max-attempts', '40');

            expect(exitCode).toBe(CardImagesExitCode.Failed);
            expect(bed.log).toContain('Skipping the rest of SKY: swudb says SKY has 265 cards, but SwuSetData.ts says 267.');
            expect(await bed.readLocalAsync('downloaded/IC27/en/040.png')).toEqual(luke);
            expect(imageRequests()).toEqual(['/cards/IC27/040.png']);
        });

        it('fails a set when swudb reveals a card above its card count', async function() {
            bed.serveSwudbSetInfo({ setCode: 'SKY', printings: [{ number: 268, name: 'Too Far' }] });

            const exitCode = await bed.runAsync('--set', 'SKY', '--locales', 'en', '--to', 'download', '--cards', '1');

            expect(exitCode).toBe(CardImagesExitCode.Failed);
            expect(bed.log).toContain('swudb reveals SKY card(s) 268 (Too Far), above the card count of 267 in SwuSetData.ts.');
        });

        it('saves none of a card\'s faces when one of them fails to download', async function() {
            bed.serveSwudbSetInfo({ setCode: 'SKY', printings: [{ number: 3, name: 'Han Solo', back: true, frontLandscape: true }] });
            bed.serveSwudbImage('/cards/SKY/003-portrait.png', leia);

            await bed.runAsync('--set', 'SKY', '--locales', 'en', '--to', 'download', '--cards', '3');

            expect(await bed.readLocalAsync('downloaded/SKY/en/003.png')).toBeNull();
            expect(bed.log).toContain('en #3: swudb lists it, but has no image at /cards/SKY/003.png');
        });
    });

    describe('English, by probing image URLs', function() {
        it('probes when swudb\'s API fails, and finds no names', async function() {
            bed.serveSwudbImage('/cards/SKY/040.png', luke);

            const exitCode = await bed.runAsync('--set', 'SKY', '--locales', 'en', '--to', 'download', '--cards', '40');

            expect(exitCode).toBe(CardImagesExitCode.Success);
            expect(bed.log).toContain('Probing image URLs instead, as the Python script does.');
            expect(await bed.readLocalAsync('downloaded/SKY/en/040.png')).toEqual(luke);
            expect((await recordOf('downloaded/SKY/en/040.source.json')).cardName).toBeUndefined();
        });

        it('#21 with --discovery probe, calls no API and probes up to --max-attempts', async function() {
            bed.serveSwudbImage('/cards/IC27/031.png', luke);

            await bed.runAsync('--set', 'IC27', '--locales', 'en', '--to', 'download', '--discovery', 'probe', '--max-attempts', '32');

            expect(bed.requestedUrls.some((url) => url.includes('/api/'))).toBeFalse();
            expect(imageRequests().sort()).toEqual(Array.from({ length: 32 }, (_, index) => `/cards/IC27/${String(index + 1).padStart(3, '0')}.png`));
            expect(bed.log).toContain('en: 1 downloaded, 0 already here, 31 not on swudb yet');
        });

        it('#3 tries a leader candidate\'s -portrait, then -back, face', async function() {
            bed.serveSwudbImage('/cards/IC27/002.png', han);
            bed.serveSwudbImage('/cards/IC27/002-back.png', leia);

            await bed.runAsync('--set', 'IC27', '--locales', 'en', '--to', 'download', '--discovery', 'probe', '--cards', '2');

            expect(imageRequests()).toEqual(['/cards/IC27/002.png', '/cards/IC27/002-portrait.png', '/cards/IC27/002-back.png']);
            expect(await bed.readLocalAsync('downloaded/IC27/en/002.png')).toEqual(leia);
            expect(await bed.readLocalAsync('downloaded/IC27/en/002-base.png')).toEqual(han);
        });

        it('#2 tries TS26\'s 2-digit numbers, saving them with 3 digits', async function() {
            bed.serveSwudbImage('/cards/TS26/45.png', luke);

            await bed.runAsync('--set', 'TS26', '--locales', 'en', '--to', 'download', '--discovery', 'probe', '--cards', '45');

            expect(await bed.readLocalAsync('downloaded/TS26/en/045.png')).toEqual(luke);
        });
    });

    describe('cards already downloaded', function() {
        it('#6 skips them unless --overwrite-downloads is set', async function() {
            bed.serveSwudbImage('/cards/IC27/040.png', luke);
            await bed.runAsync('--set', 'IC27', '--locales', 'en', '--to', 'download', '--discovery', 'probe', '--cards', '40');
            bed.serveSwudbImage('/cards/IC27/040.png', leia);

            await bed.runAsync('--set', 'IC27', '--locales', 'en', '--to', 'download', '--discovery', 'probe', '--cards', '40');
            expect(bed.log).toContain('en: 0 downloaded, 1 already here');
            expect(await bed.readLocalAsync('downloaded/IC27/en/040.png')).toEqual(luke);

            await bed.runAsync('--set', 'IC27', '--locales', 'en', '--to', 'download', '--discovery', 'probe', '--cards', '40', '--overwrite-downloads');
            expect(await bed.readLocalAsync('downloaded/IC27/en/040.png')).toEqual(leia);
        });

        it('tries swudb again for an English image substituted from FFG, keeping it until swudb has the card', async function() {
            bed.serveFfgIndex('IC27', CardImageLocale.English, [{ cardNumber: 40, front: 'https://ffg.test/en/040.png' }]);
            bed.serveImage('https://ffg.test/en/040.png', han);
            await bed.runAsync('--set', 'IC27', '--locales', 'en', '--to', 'download', '--discovery', 'probe', '--cards', '40', '--ffg-en-fallback');
            expect((await recordOf('downloaded/IC27/en/040.source.json')).source).toBe(CardImageSource.FfgEnglish);

            await bed.runAsync('--set', 'IC27', '--locales', 'en', '--to', 'download', '--discovery', 'probe', '--cards', '40');
            expect(await bed.readLocalAsync('downloaded/IC27/en/040.png')).toEqual(han);

            bed.serveSwudbImage('/cards/IC27/040.png', luke);
            await bed.runAsync('--set', 'IC27', '--locales', 'en', '--to', 'download', '--discovery', 'probe', '--cards', '40');
            expect(await bed.readLocalAsync('downloaded/IC27/en/040.png')).toEqual(luke);
            expect((await recordOf('downloaded/IC27/en/040.source.json')).source).toBe(CardImageSource.Swudb);
        });
    });

    it('#9 --ffg-en-fallback fills English cards swudb lacks from FFG\'s English images', async function() {
        bed.serveSwudbImage('/cards/IC27/040.png', luke);
        bed.serveFfgIndex('IC27', CardImageLocale.English, [{ cardNumber: 41, front: 'https://ffg.test/en/041.png' }]);
        bed.serveImage('https://ffg.test/en/041.png', leia);

        await bed.runAsync('--set', 'IC27', '--locales', 'en', '--to', 'download', '--discovery', 'probe', '--cards', '40,41,42', '--ffg-en-fallback');

        expect(await bed.readLocalAsync('downloaded/IC27/en/041.png')).toEqual(leia);
        expect((await recordOf('downloaded/IC27/en/041.source.json')).source).toBe(CardImageSource.FfgEnglish);
        expect(bed.log).toContain('FFG English fallback: substituted 1 of 2 card(s): 41; still missing: 42');
        expect(bed.log).toContain('en: 1 downloaded, 0 already here, 1 not on swudb yet');
    });

    describe('other locales, from FFG', function() {
        it('#8 saves a leader\'s artBack as NNN and artFront as NNN-base, to match swudb', async function() {
            bed.serveFfgIndex('IC27', CardImageLocale.French, [
                { cardNumber: 3, front: 'https://ffg.test/fr/003-front.png', back: 'https://ffg.test/fr/003-back.png' },
                { cardNumber: 40, front: 'https://ffg.test/fr/040.png' },
            ]);
            bed.serveImage('https://ffg.test/fr/003-front.png', han);
            bed.serveImage('https://ffg.test/fr/003-back.png', leia);
            bed.serveImage('https://ffg.test/fr/040.png', luke);

            await bed.runAsync('--set', 'IC27', '--locales', 'fr', '--to', 'download', '--cards', '3,40,41');

            expect(await bed.readLocalAsync('downloaded/IC27/fr/003.png')).toEqual(leia);
            expect(await bed.readLocalAsync('downloaded/IC27/fr/003-base.png')).toEqual(han);
            expect(await bed.readLocalAsync('downloaded/IC27/fr/040.png')).toEqual(luke);
            expect((await recordOf('downloaded/IC27/fr/040.source.json')).source).toBe(CardImageSource.Ffg);
            expect(bed.log).toContain('fr: 2 downloaded, 0 already here');
        });

        it('#7 leaves cards FFG hasn\'t published to the fallback stage, warning when its index stopped early', async function() {
            await bed.runAsync('--set', 'IC27', '--locales', 'fr', '--to', 'download', '--cards', '40');

            expect(bed.log).toContain('The FFG index for IC27 (fr) stopped at page 1: HTTP 404.');
            expect(bed.log).toContain('fr: FFG has no images for IC27 yet; the fallback stage gives its cards English copies');
        });
    });
});

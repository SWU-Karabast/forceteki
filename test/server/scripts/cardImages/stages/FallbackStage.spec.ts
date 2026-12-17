import { CardImagesExitCode } from '../../../../../server/scripts/cardImages/CardImagesOptions';
import { StageTestBed } from './StageTestBed';

describe('Card images run: fallback stage', function() {
    const cardFolders = ['standard/large', 'standard/small', 'truncated/large', 'truncated/small'];
    let bed: StageTestBed;

    beforeEach(async function() {
        bed = await StageTestBed.createAsync();
    });

    afterEach(async function() {
        await bed.disposeAsync();
    });

    /** Writes a card's processed images in a locale; the bytes only need to be told apart. */
    async function writeProcessedAsync(locale: string, stem: string, content: string, folders = cardFolders): Promise<void> {
        for (const folder of folders) {
            await bed.writeLocalAsync(`processed/IC27/${locale}/${folder}/${stem}.webp`, Buffer.from(`${content} ${folder}`));
        }
    }

    async function textOf(relativePath: string): Promise<string | null> {
        return (await bed.readLocalAsync(relativePath))?.toString() ?? null;
    }

    function runFallbackAsync(...argv: string[]): Promise<CardImagesExitCode> {
        return bed.runAsync('--set', 'IC27', '--from', 'fallback', '--to', 'fallback', ...argv);
    }

    it('#13 copies the English images into each locale with no download of its own, and lists them', async function() {
        await writeProcessedAsync('en', '040', 'en-040');
        await writeProcessedAsync('en', '041', 'en-041', ['standard/large', 'standard/small']);
        await bed.writeLocalAsync('downloaded/IC27/de/040.png', Buffer.from('FFG image'));
        await writeProcessedAsync('de', '040', 'de-040');

        const exitCode = await runFallbackAsync('--locales', 'en,fr,de');

        expect(exitCode).toBe(CardImagesExitCode.Success);
        for (const folder of cardFolders) {
            expect(await textOf(`processed/IC27/fr/${folder}/040.webp`)).toBe(`en-040 ${folder}`);
            expect(await textOf(`processed/IC27/de/${folder}/040.webp`)).toBe(`de-040 ${folder}`);
        }
        expect(await textOf('processed/IC27/fr/standard/large/041.webp')).toBe('en-041 standard/large');
        expect(await textOf('processed/IC27/fr/truncated/large/041.webp')).toBeNull();
        expect(bed.output).toEqual(jasmine.arrayContaining([
            '  · 8 card image file(s) copied or refreshed from en',
            '  de: 1 card',
            '    - 041',
            '  fr: 2 cards',
            '    - 040',
            '    - 041',
        ]));
    });

    it('refreshes an English copy when the English image changes, which the Python script never did', async function() {
        await writeProcessedAsync('en', '040', 'old');
        await runFallbackAsync('--locales', 'en,fr');
        await writeProcessedAsync('en', '040', 'new');

        await runFallbackAsync('--locales', 'en,fr');

        expect(await textOf('processed/IC27/fr/standard/large/040.webp')).toBe('new standard/large');
        expect(bed.log).toContain('4 card image file(s) copied or refreshed from en');
    });

    it('#14 --strict-locales exits 3 when a locale is served English images, even copies made by an earlier run', async function() {
        await writeProcessedAsync('en', '040', 'en-040');
        await runFallbackAsync('--locales', 'en,fr');

        const exitCode = await bed.runAsync('--set', 'IC27', '--locales', 'en,fr', '--from', 'fallback', '--strict-locales');

        expect(exitCode).toBe(CardImagesExitCode.StrictLocales);
        expect(bed.log).toContain('--strict-locales: stopping before upload. 1 locale(s) lack 1 card image(s) and would be served English ones:');
        expect(bed.store.requests.filter((request) => request.operation === 'put')).toEqual([]);
    });

    it('reports every locale complete when none needs a copy', async function() {
        await writeProcessedAsync('en', '040', 'en-040');
        await bed.writeLocalAsync('downloaded/IC27/fr/040.png', Buffer.from('FFG image'));

        expect(await runFallbackAsync('--locales', 'en,fr', '--strict-locales')).toBe(CardImagesExitCode.Success);
        expect(bed.log).toContain('(none: every locale has its own images)');
    });

    it('is skipped when English is the only locale', async function() {
        await runFallbackAsync('--locales', 'en');

        expect(bed.log).toContain('Fallback (skipped: only en in --locales)');
    });
});

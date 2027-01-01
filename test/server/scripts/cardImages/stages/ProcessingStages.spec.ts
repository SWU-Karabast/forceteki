import sharp from 'sharp';
import { CardImagesExitCode } from '../../../../../server/scripts/cardImages/CardImagesOptions';
import { cardPngAsync, StageTestBed } from './StageTestBed';

describe('Card images run: resize and truncate stages', function() {
    let bed: StageTestBed;

    beforeEach(async function() {
        bed = await StageTestBed.createAsync();
    });

    afterEach(async function() {
        await bed.disposeAsync();
    });

    async function sizeOf(relativePath: string): Promise<string | null> {
        const bytes = await bed.readLocalAsync(relativePath);
        if (!bytes) {
            return null;
        }
        const { width, height, format } = await sharp(bytes).metadata();
        return `${format} ${width}x${height}`;
    }

    it('#10 makes each download\'s standard images: longest side 400 and 200 px, as WebP', async function() {
        await bed.writeLocalAsync('downloaded/IC27/en/040.png', await cardPngAsync(1));
        await bed.writeLocalAsync('downloaded/IC27/fr/041.png', await cardPngAsync(2, true));

        const exitCode = await bed.runAsync('--set', 'IC27', '--locales', 'en,fr', '--from', 'resize', '--to', 'resize');

        expect(exitCode).toBe(CardImagesExitCode.Success);
        expect(await sizeOf('processed/IC27/en/standard/large/040.webp')).toBe('webp 285x400');
        expect(await sizeOf('processed/IC27/en/standard/small/040.webp')).toBe('webp 142x200');
        expect(await sizeOf('processed/IC27/fr/standard/large/041.webp')).toBe('webp 400x285');
        expect(bed.log).toContain('en: 1 resized');
    });

    it('#11 makes truncated images from standard large ones, skipping landscape images', async function() {
        await bed.writeLocalAsync('downloaded/IC27/en/040.png', await cardPngAsync(1));
        await bed.writeLocalAsync('downloaded/IC27/en/041.png', await cardPngAsync(2, true));

        await bed.runAsync('--set', 'IC27', '--locales', 'en', '--from', 'resize', '--to', 'truncate');

        // The top 255 and bottom 32 rows of the 285 x 400 standard image, joined: 285 x 287, scaled down.
        expect(await sizeOf('processed/IC27/en/truncated/large/040.webp')).toBe('webp 178x180');
        expect(await sizeOf('processed/IC27/en/truncated/small/040.webp')).toBe('webp 99x100');
        expect(await sizeOf('processed/IC27/en/truncated/large/041.webp')).toBeNull();
        expect(bed.log).toContain('en: 1 truncated, 1 landscape skipped');
    });

    it('reports a download that can\'t be read and carries on with the others', async function() {
        await bed.writeLocalAsync('downloaded/IC27/en/040.png', Buffer.from('<html>blocked</html>'));
        await bed.writeLocalAsync('downloaded/IC27/en/041.png', await cardPngAsync(2));

        const exitCode = await bed.runAsync('--set', 'IC27', '--locales', 'en', '--from', 'resize', '--to', 'resize');

        expect(exitCode).toBe(CardImagesExitCode.Success);
        expect(bed.log).toContain('en: 1 resized, 1 couldn\'t be read');
        expect(bed.log).toContain('! en/040: The image couldn\'t be decoded');
        expect(await sizeOf('processed/IC27/en/standard/large/041.webp')).toBe('webp 285x400');
    });

    it('skips a download not named like a card image, and with --cards, every card not named', async function() {
        await bed.writeLocalAsync('downloaded/IC27/en/luke.png', await cardPngAsync(1));
        await bed.writeLocalAsync('downloaded/IC27/en/040.png', await cardPngAsync(1));
        await bed.writeLocalAsync('downloaded/IC27/en/041.png', await cardPngAsync(2));

        await bed.runAsync('--set', 'IC27', '--locales', 'en', '--from', 'resize', '--to', 'resize', '--cards', '41');

        expect(bed.log).toContain('Skipping en/luke.png: it isn\'t named like a card image');
        expect(await sizeOf('processed/IC27/en/standard/large/040.webp')).toBeNull();
        expect(await sizeOf('processed/IC27/en/standard/large/041.webp')).toBe('webp 285x400');
    });
});

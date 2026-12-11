import { promises as fs } from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { CardImageFace, CardImageFormat, CardImageLocale, CardImageSize } from '../../../../../server/utils/cardImages/CardImageKeys';
import { LocalWorkdir } from '../../../../../server/scripts/cardImages/workdir/LocalWorkdir';

describe('The local working folder', function() {
    let root: string;
    let workdir: LocalWorkdir;

    beforeEach(async function() {
        root = await fs.mkdtemp(path.join(os.tmpdir(), 'card-images-spec-'));
        workdir = new LocalWorkdir(root);
    });

    afterEach(async function() {
        await fs.rm(root, { recursive: true, force: true });
    });

    function relative(filePath: string): string {
        return path.relative(root, filePath).split(path.sep)
            .join('/');
    }

    it('lays files out like the Python script\'s card-images folder', function() {
        expect(relative(workdir.cardDownloadPath('IC27', CardImageLocale.French, 1, CardImageFace.Primary))).toBe('downloaded/IC27/fr/001.png');
        expect(relative(workdir.cardDownloadPath('IC27', CardImageLocale.English, 1, CardImageFace.Base))).toBe('downloaded/IC27/en/001-base.png');
        expect(relative(workdir.tokenDownloadPath('IC27', CardImageLocale.English, '3941784506'))).toBe('downloaded/TIC27/en/3941784506.png');
        expect(relative(workdir.cardImagePath({
            setCode: 'IC27', locale: CardImageLocale.German, format: CardImageFormat.Truncated, size: CardImageSize.Small, cardNumber: 83, face: CardImageFace.Primary,
        }))).toBe('processed/IC27/de/truncated/small/083.webp');
        expect(relative(workdir.tokenImagePath('IC27', CardImageLocale.English, CardImageFormat.Standard, '3941784506'))).toBe('processed/TIC27/en/standard/3941784506.webp');
    });

    it('refuses a set code or token id that could reach outside its folder', function() {
        expect(() => workdir.cardDownloadFolder('../IC27', CardImageLocale.English)).toThrowError('Set code must be upper-case letters and digits, got \'../IC27\'');
        expect(() => workdir.tokenDownloadPath('IC27', CardImageLocale.English, '../1')).toThrowError('Token id must be numeric, got \'../1\'');
    });

    it('writes a file, creating its folders, and leaves no temporary file behind', async function() {
        const filePath = workdir.cardDownloadPath('IC27', CardImageLocale.English, 14, CardImageFace.Primary);

        await workdir.writeFileAsync(filePath, Buffer.from('first'));
        await workdir.writeFileAsync(filePath, Buffer.from('second'));

        expect((await workdir.readFileAsync(filePath)).toString()).toBe('second');
        expect(await fs.readdir(path.dirname(filePath))).toEqual(['014.png']);
    });

    it('reads a missing file as null', async function() {
        expect(await workdir.readFileAsync(path.join(root, 'missing.png'))).toBeNull();
        expect(await workdir.existsAsync(path.join(root, 'missing.png'))).toBeFalse();
    });

    it('lists the files with the extensions asked for, sorted, ignoring case and folders', async function() {
        const folder = workdir.cardDownloadFolder('IC27', CardImageLocale.English);
        for (const name of ['013.png', '001.PNG', 'notes.txt', '009.png.1a2b.partial']) {
            await workdir.writeFileAsync(path.join(folder, name), Buffer.from('x'));
        }
        await fs.mkdir(path.join(folder, 'old.png'));

        expect(await workdir.listFilesAsync(folder, ['.png'])).toEqual(['001.PNG', '013.png']);
        expect(await workdir.listFilesAsync(path.join(root, 'missing'), ['.png'])).toEqual([]);
    });
});

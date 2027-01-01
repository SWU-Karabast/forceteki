import { promises as fs } from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { CardImageSource } from '../../../../../server/utils/cardImages/CardImageLabels';
import { describeDownloadAsync, readSourceRecordAsync, saveDownloadsAsync } from '../../../../../server/scripts/cardImages/stages/SourceRecord';
import { LocalWorkdir } from '../../../../../server/scripts/cardImages/workdir/LocalWorkdir';

describe('SourceRecord', function() {
    let root: string;
    let workdir: LocalWorkdir;
    let imagePath: string;

    beforeEach(async function() {
        root = await fs.mkdtemp(path.join(os.tmpdir(), 'card-images-source-record-'));
        workdir = new LocalWorkdir(root);
        imagePath = path.join(root, 'downloaded', 'SKY', 'en', '040.png');
    });

    afterEach(async function() {
        await fs.rm(root, { recursive: true, force: true });
    });

    function saveAsync({ etag, cardName }: { etag?: string; cardName?: string } = { etag: '"abc"', cardName: 'Luke Skywalker' }): Promise<void> {
        return saveDownloadsAsync(workdir, [{ path: imagePath, image: { url: 'https://swudb.com/images/cards/SKY/040.png', bytes: Buffer.from('image'), etag }, source: CardImageSource.Swudb, cardName }]);
    }

    it('saves the record beside the image, and reads it back', async function() {
        await saveAsync();

        expect(await workdir.readFileAsync(imagePath)).toEqual(Buffer.from('image'));
        expect(await readSourceRecordAsync(workdir, imagePath)).toEqual({
            source: CardImageSource.Swudb,
            url: 'https://swudb.com/images/cards/SKY/040.png',
            etag: '"abc"',
            cardName: 'Luke Skywalker',
            sha256: '6105d6cc76af400325e94d588ce511be5bfdbb73b437dc51eca43917d7a43e3d',
        });
        expect(await workdir.existsAsync(path.join(root, 'downloaded', 'SKY', 'en', '040.source.json'))).toBeTrue();
    });

    it('describes an unchanged download by its record', async function() {
        await saveAsync();

        expect(await describeDownloadAsync(workdir, imagePath)).toEqual({ source: CardImageSource.Swudb, sourceEtag: '"abc"', cardName: 'Luke Skywalker' });
    });

    it('leaves out an ETag or name the source didn\'t give', async function() {
        await saveAsync({});

        expect(await describeDownloadAsync(workdir, imagePath)).toEqual({ source: CardImageSource.Swudb });
    });

    it('describes an image replaced by hand as a manual correction, keeping the card\'s name', async function() {
        await saveAsync();
        await workdir.writeFileAsync(imagePath, Buffer.from('a corrected image'));

        expect(await describeDownloadAsync(workdir, imagePath)).toEqual({ source: CardImageSource.Manual, cardName: 'Luke Skywalker' });
    });

    it('describes an image with no record, or a record it can\'t read, as a manual correction', async function() {
        await workdir.writeFileAsync(imagePath, Buffer.from('image'));
        expect(await describeDownloadAsync(workdir, imagePath)).toEqual({ source: CardImageSource.Manual });

        await workdir.writeFileAsync(workdir.sourceRecordPath(imagePath), Buffer.from('{ not json'));
        expect(await describeDownloadAsync(workdir, imagePath)).toEqual({ source: CardImageSource.Manual });

        await workdir.writeFileAsync(workdir.sourceRecordPath(imagePath), Buffer.from(JSON.stringify({ source: 'somewhere', url: '', sha256: '' })));
        expect(await readSourceRecordAsync(workdir, imagePath)).toBeNull();
    });
});

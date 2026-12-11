import {
    CardImageOrientation,
    CardImageSource,
    readCardImageFileLabels,
    readCardMainFileLabels,
    writeCardImageFileLabels,
    writeCardMainFileLabels
} from '../../../../server/utils/cardImages/CardImageLabels';
import type { ICardImageFileLabels, ICardMainFileLabels } from '../../../../server/utils/cardImages/CardImageLabels';

describe('CardImageLabels', function() {
    const fileLabels: ICardImageFileLabels = {
        source: CardImageSource.Swudb,
        sourceEtag: '"1dd5db4560986e5"',
        processingVersion: 1,
    };

    const mainFileLabels: ICardMainFileLabels = {
        ...fileLabels,
        cardName: 'Moff Gideon',
        orientation: CardImageOrientation.Portrait,
        pinned: false,
    };

    describe('file labels', function() {
        it('are written as kb- metadata', function() {
            expect(writeCardImageFileLabels(fileLabels)).toEqual({
                'kb-source': 'swudb',
                'kb-source-etag': '"1dd5db4560986e5"',
                'kb-processing-version': '1',
            });
        });

        it('read back as they were written', function() {
            expect(readCardImageFileLabels(writeCardImageFileLabels(fileLabels))).toEqual(fileLabels);
        });

        it('leave out the source ETag when the source sent none', function() {
            const englishCopy: ICardImageFileLabels = { source: CardImageSource.EnglishCopy, processingVersion: 2 };
            const metadata = writeCardImageFileLabels(englishCopy);

            expect(Object.keys(metadata)).not.toContain('kb-source-etag');
            expect(readCardImageFileLabels(metadata)).toEqual(englishCopy);
        });

        it('can be read from a main file', function() {
            expect(readCardImageFileLabels(writeCardMainFileLabels(mainFileLabels))).toEqual(fileLabels);
        });

        it('refuse a processing version that is not a positive integer', function() {
            expect(() => writeCardImageFileLabels({ ...fileLabels, processingVersion: 0 })).toThrowError(/Processing version/);
        });

        it('refuse a source ETag that S3 metadata cannot hold', function() {
            expect(() => writeCardImageFileLabels({ ...fileLabels, sourceEtag: '"étag"' })).toThrowError(/ASCII/);
        });
    });

    describe('main-file labels', function() {
        it('read back as they were written', function() {
            expect(readCardMainFileLabels(writeCardMainFileLabels(mainFileLabels))).toEqual(mainFileLabels);
        });

        it('keep a pinned, landscape card', function() {
            const pinnedBase: ICardMainFileLabels = {
                source: CardImageSource.Manual,
                processingVersion: 3,
                cardName: 'Echo Base',
                orientation: CardImageOrientation.Landscape,
                pinned: true,
            };

            expect(readCardMainFileLabels(writeCardMainFileLabels(pinnedBase))).toEqual(pinnedBase);
        });

        it('URI-encode card names so the metadata stays ASCII', function() {
            const nonAsciiName: ICardMainFileLabels = { ...mainFileLabels, cardName: 'Chirrut Îmwe, One with the Force' };
            const metadata = writeCardMainFileLabels(nonAsciiName);

            expect(metadata['kb-card-name']).toBe('Chirrut%20%C3%8Emwe%2C%20One%20with%20the%20Force');
            for (const value of Object.values(metadata)) {
                expect(value).toMatch(/^[\x20-\x7e]*$/);
            }
            expect(readCardMainFileLabels(metadata)).toEqual(nonAsciiName);
        });

        it('are not found on a file that only has file labels', function() {
            expect(readCardMainFileLabels(writeCardImageFileLabels(fileLabels))).toBeNull();
        });
    });

    describe('reading', function() {
        it('returns null for a file with no labels, such as one uploaded in the AWS console', function() {
            expect(readCardImageFileLabels(undefined)).toBeNull();
            expect(readCardImageFileLabels({})).toBeNull();
            expect(readCardMainFileLabels(undefined)).toBeNull();
        });

        it('returns null for malformed labels', function() {
            const valid = writeCardMainFileLabels(mainFileLabels);
            const malformed: Record<string, string>[] = [
                { ...valid, 'kb-source': 'dropbox' },
                { ...valid, 'kb-processing-version': '0' },
                { ...valid, 'kb-processing-version': 'v1' },
                { ...valid, 'kb-orientation': 'sideways' },
                { ...valid, 'kb-pinned': 'yes' },
                { ...valid, 'kb-card-name': '%E0%A4%A' },
            ];

            for (const metadata of malformed) {
                expect(readCardMainFileLabels(metadata)).withContext(JSON.stringify(metadata))
                    .toBeNull();
            }
        });

        it('accepts keys in any case and ignores other metadata', function() {
            const metadata = {
                'KB-Source': 'ffg',
                'Kb-Processing-Version': '4',
                'uploaded-by': 'someone',
            };

            expect(readCardImageFileLabels(metadata)).toEqual({ source: CardImageSource.Ffg, processingVersion: 4 });
        });
    });
});

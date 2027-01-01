import { CardImageSource, writeCardImageFileLabels } from '../../../../../server/utils/cardImages/CardImageLabels';
import { CardImageCacheControl } from '../../../../../server/scripts/cardImages/CardImagesOptions';
import type { IStoredObjectHead } from '../../../../../server/scripts/cardImages/storage/ICardImageStore';
import { classifyUpload, mayEnglishCopyReplace, UploadCheckStatus } from '../../../../../server/scripts/cardImages/stages/UploadCheck';

describe('UploadCheck', function() {
    const md5 = '0123456789abcdef0123456789abcdef';
    const otherMd5 = 'fedcba9876543210fedcba9876543210';
    const labels = writeCardImageFileLabels({ source: CardImageSource.Swudb, sourceEtag: '"abc"', processingVersion: 1 });

    function head(fields: Partial<IStoredObjectHead> = {}): IStoredObjectHead {
        return {
            key: 'cards/SKY/fr/standard/large/040.webp',
            etag: `"${md5}"`,
            size: 100,
            lastModified: new Date(Date.UTC(2026, 0, 1)),
            contentType: 'image/webp',
            cacheControl: CardImageCacheControl.Preview,
            metadata: { ...labels },
            ...fields,
        };
    }

    describe('classifyUpload', function() {
        it('finds a file S3 doesn\'t have new', function() {
            expect(classifyUpload(null, md5, CardImageCacheControl.Preview, labels)).toBe(UploadCheckStatus.New);
        });

        it('finds a file with the same bytes, headers and labels up to date', function() {
            expect(classifyUpload(head(), md5, CardImageCacheControl.Preview, labels)).toBe(UploadCheckStatus.UpToDate);
        });

        it('finds a file changed when its bytes differ, whatever else does', function() {
            expect(classifyUpload(head({ cacheControl: 'no-cache' }), otherMd5, CardImageCacheControl.Preview, labels)).toBe(UploadCheckStatus.Changed);
        });

        it('finds a multipart upload changed, since its ETag isn\'t an MD5', function() {
            expect(classifyUpload(head({ etag: `"${md5}-2"` }), md5, CardImageCacheControl.Preview, labels)).toBe(UploadCheckStatus.Changed);
        });

        it('finds only the headers changed when the Cache-Control, content type or labels differ', function() {
            const cases: Partial<IStoredObjectHead>[] = [
                { cacheControl: CardImageCacheControl.Released },
                { contentType: 'binary/octet-stream' },
                { metadata: {} },
                { metadata: { ...labels, 'kb-source-etag': '"older"' } },
                { metadata: { ...labels, 'kb-extra': 'x' } },
            ];

            for (const fields of cases) {
                expect(classifyUpload(head(fields), md5, CardImageCacheControl.Preview, labels)).withContext(JSON.stringify(fields))
                    .toBe(UploadCheckStatus.HeadersChanged);
            }
        });

        it('compares label keys without regard to case, as S3 lowercases them', function() {
            const upperCased = Object.fromEntries(Object.entries(labels).map(([key, value]) => [key.toUpperCase(), value]));

            expect(classifyUpload(head(), md5, CardImageCacheControl.Preview, upperCased)).toBe(UploadCheckStatus.UpToDate);
        });
    });

    describe('mayEnglishCopyReplace', function() {
        const englishHead = head({ key: 'cards/SKY/en/standard/large/040.webp' });

        it('lets an English copy replace a file labelled as an English copy', function() {
            const copy = head({ metadata: writeCardImageFileLabels({ source: CardImageSource.EnglishCopy, processingVersion: 1 }) });

            expect(mayEnglishCopyReplace(copy, englishHead)).toBeTrue();
        });

        it('never lets one replace a file labelled as from FFG or made by hand, even with the English image\'s bytes', function() {
            for (const source of [CardImageSource.Ffg, CardImageSource.Manual]) {
                const localized = head({ metadata: writeCardImageFileLabels({ source, processingVersion: 1 }) });

                expect(mayEnglishCopyReplace(localized, englishHead)).withContext(source)
                    .toBeFalse();
            }
        });

        it('lets one replace an unlabelled file only if it has the English image\'s bytes', function() {
            expect(mayEnglishCopyReplace(head({ metadata: {} }), englishHead)).toBeTrue();
            expect(mayEnglishCopyReplace(head({ metadata: {}, etag: `"${otherMd5}"` }), englishHead)).toBeFalse();
        });

        it('keeps an unlabelled file when there is no English image to compare, or either ETag is a multipart one', function() {
            expect(mayEnglishCopyReplace(head({ metadata: {} }), null)).toBeFalse();
            expect(mayEnglishCopyReplace(head({ metadata: {}, etag: `"${md5}-2"` }), head({ etag: `"${md5}-2"` }))).toBeFalse();
            expect(mayEnglishCopyReplace(head({ metadata: {} }), head({ etag: `"${md5}-2"` }))).toBeFalse();
        });
    });
});

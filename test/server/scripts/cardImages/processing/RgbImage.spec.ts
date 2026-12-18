import { crc32, deflateSync } from 'node:zlib';
import sharp from 'sharp';
import { decodeToRgbAsync, encodeWebpAsync, ImageDecodeError, resizeLanczosAsync } from '../../../../../server/scripts/cardImages/processing/RgbImage';
import { testPattern } from './TestPattern';

/** PNG colour types used here. */
enum PngColourType {
    Greyscale = 0,
    Rgb = 2,
    Palette = 3,
    RgbAlpha = 6,
}

/**
 * A minimal 8-bit PNG, written by hand so the spec controls every byte (sharp would quantize a
 * palette and may change the colour stored under a transparent pixel).
 */
function buildPng(width: number, height: number, colourType: PngColourType, rows: number[][], extraChunks: { type: string; data: number[] }[] = []): Buffer {
    const chunk = (type: string, data: Buffer): Buffer => {
        const length = Buffer.alloc(4);
        length.writeUInt32BE(data.length);
        const typeAndData = Buffer.concat([Buffer.from(type, 'ascii'), data]);
        const checksum = Buffer.alloc(4);
        checksum.writeUInt32BE(crc32(typeAndData));
        return Buffer.concat([length, typeAndData, checksum]);
    };

    const header = Buffer.alloc(13);
    header.writeUInt32BE(width, 0);
    header.writeUInt32BE(height, 4);
    header[8] = 8;
    header[9] = colourType;

    // Each row starts with filter type 0 (none).
    const pixels = Buffer.from(rows.flatMap((row) => [0, ...row]));
    return Buffer.concat([
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
        chunk('IHDR', header),
        ...extraChunks.map((extra) => chunk(extra.type, Buffer.from(extra.data))),
        chunk('IDAT', deflateSync(pixels)),
        chunk('IEND', Buffer.alloc(0)),
    ]);
}

describe('Decoding and encoding card images', function() {
    describe('decoding', function() {
        it('reads RGB as it is', async function() {
            const image = await decodeToRgbAsync(buildPng(2, 1, PngColourType.Rgb, [[1, 2, 3, 250, 251, 252]]));

            expect(image.width).toBe(2);
            expect(image.height).toBe(1);
            expect(Array.from(image.data)).toEqual([1, 2, 3, 250, 251, 252]);
        });

        // As the Python pipeline's loader does: transparency is dropped, not blended with a background.
        it('keeps the colour stored under a transparent pixel', async function() {
            const image = await decodeToRgbAsync(buildPng(2, 1, PngColourType.RgbAlpha, [[200, 100, 50, 0, 10, 20, 30, 128]]));

            expect(Array.from(image.data)).toEqual([200, 100, 50, 10, 20, 30]);
        });

        it('keeps a transparent palette entry\'s colour', async function() {
            const png = buildPng(2, 1, PngColourType.Palette, [[0, 1]], [
                { type: 'PLTE', data: [200, 100, 50, 10, 20, 30] },
                { type: 'tRNS', data: [0] },
            ]);

            expect(Array.from((await decodeToRgbAsync(png)).data)).toEqual([200, 100, 50, 10, 20, 30]);
        });

        it('turns greyscale into equal RGB', async function() {
            const image = await decodeToRgbAsync(buildPng(2, 1, PngColourType.Greyscale, [[77, 0]]));

            expect(Array.from(image.data)).toEqual([77, 77, 77, 0, 0, 0]);
        });

        it('explains bytes that aren\'t an image, such as an error page saved as a download', async function() {
            await expectAsync(decodeToRgbAsync(Buffer.from('<html>Not found</html>'))).toBeRejectedWithError(ImageDecodeError, /^The image couldn't be decoded: /);
        });
    });

    it('resizes to exactly the size asked for', async function() {
        const resized = await resizeLanczosAsync({ width: 30, height: 40, data: testPattern(30, 40, 1) }, 21, 29);

        expect(resized.width).toBe(21);
        expect(resized.height).toBe(29);
        expect(resized.data.length).toBe(21 * 29 * 3);
    });

    it('encodes lossy WebP at the quality given', async function() {
        const image = { width: 30, height: 40, data: testPattern(30, 40, 1) };
        const high = await encodeWebpAsync(image, 90);
        const low = await encodeWebpAsync(image, 20);

        expect(await sharp(high).metadata()).toEqual(jasmine.objectContaining({ format: 'webp', width: 30, height: 40 }));
        expect(low.length).toBeLessThan(high.length);
    });
});

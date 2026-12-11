import sharp from 'sharp';
import { defaultImageSettings } from '../../../../../server/scripts/cardImages/CardImagesOptions';
import {
    cardStandardDimensions,
    cardTruncatedDimensions,
    makeStandardImagesAsync,
    makeTruncatedImagesAsync,
    tokenStandardDimensions,
    tokenTruncatedDimensions,
    TruncateSkipReason
} from '../../../../../server/scripts/cardImages/processing/ImageVariants';
import { decodeToRgbAsync } from '../../../../../server/scripts/cardImages/processing/RgbImage';
import { testPattern } from './TestPattern';

type Rgb = [number, number, number];

/** A lossless PNG of the given pixels. */
function png(width: number, height: number, data: Buffer): Promise<Buffer> {
    return sharp(data, { raw: { width, height, channels: 3 } }).png()
        .toBuffer();
}

/** A portrait image in three bands: red above row `topEnd`, green down to row `bottomStart`, blue below. */
function bandedImage(width: number, height: number, topEnd: number, bottomStart: number): Buffer {
    const data = Buffer.alloc(width * height * 3);
    for (let y = 0; y < height; y++) {
        const colour: Rgb = y < topEnd ? [255, 0, 0] : y < bottomStart ? [0, 255, 0] : [0, 0, 255];
        for (let x = 0; x < width; x++) {
            data.set(colour, (y * width + x) * 3);
        }
    }
    return data;
}

async function pixelsOf(webp: Buffer): Promise<{ width: number; height: number; at: (x: number, y: number) => Rgb; greenMax: number }> {
    const image = await decodeToRgbAsync(webp);
    let greenMax = 0;
    for (let i = 1; i < image.data.length; i += 3) {
        greenMax = Math.max(greenMax, image.data[i]);
    }
    const at = (x: number, y: number): Rgb => {
        const offset = (y * image.width + x) * 3;
        return [image.data[offset], image.data[offset + 1], image.data[offset + 2]];
    };
    return { width: image.width, height: image.height, at, greenMax };
}

function expectCloseTo(actual: Rgb, expected: Rgb): void {
    actual.forEach((value, channel) => expect(Math.abs(value - expected[channel])).toBeLessThanOrEqual(24, `channel ${channel} of [${actual}]`));
}

describe('Card image variants', function() {
    it('uses the Python pipeline\'s sizes for cards and tokens', function() {
        expect(cardStandardDimensions(defaultImageSettings)).toEqual([400, 200]);
        expect(cardTruncatedDimensions(defaultImageSettings)).toEqual([180, 100]);
        expect(tokenStandardDimensions(defaultImageSettings)).toEqual([400]);
        expect(tokenTruncatedDimensions(defaultImageSettings)).toEqual([180]);
    });

    describe('standard images', function() {
        it('scale the source to each longest side and save WebP', async function() {
            const source = await png(745, 1040, testPattern(745, 1040, 1));

            const [large, small] = await makeStandardImagesAsync(source, [400, 200], defaultImageSettings);

            expect(await sharp(large).metadata()).toEqual(jasmine.objectContaining({ format: 'webp', width: 286, height: 400 }));
            expect(await sharp(small).metadata()).toEqual(jasmine.objectContaining({ format: 'webp', width: 143, height: 200 }));
        });

        it('keep a landscape image landscape', async function() {
            const source = await png(1040, 745, testPattern(1040, 745, 1));

            const [large] = await makeStandardImagesAsync(source, [400], defaultImageSettings);

            expect(await sharp(large).metadata()).toEqual(jasmine.objectContaining({ width: 400, height: 286 }));
        });

        it('come out the same every time', async function() {
            const source = await png(120, 167, testPattern(120, 167, 3));

            const first = await makeStandardImagesAsync(source, [400, 200], defaultImageSettings);
            const second = await makeStandardImagesAsync(source, [400, 200], defaultImageSettings);

            expect(first.map((image) => image.toString('base64'))).toEqual(second.map((image) => image.toString('base64')));
        });
    });

    describe('truncated images', function() {
        it('join the top 255 rows to the bottom 32 and scale them to each longest side', async function() {
            // A 286 × 400 standard large image: the green middle band must not appear.
            const standardLarge = await png(286, 400, bandedImage(286, 400, 255, 368));

            const result = await makeTruncatedImagesAsync(standardLarge, [180, 100], defaultImageSettings);

            expect(result.skipped).toBeUndefined();
            const [large, small] = await Promise.all(result.images.map((image) => pixelsOf(image)));
            expect([large.width, large.height]).toEqual([179, 180]);
            expect([small.width, small.height]).toEqual([99, 100]);
            for (const image of [large, small]) {
                const middle = Math.floor(image.width / 2);
                expectCloseTo(image.at(middle, 0), [255, 0, 0]);
                expectCloseTo(image.at(middle, Math.floor(image.height * 0.8)), [255, 0, 0]);
                expectCloseTo(image.at(middle, image.height - 1), [0, 0, 255]);
                expect(image.greenMax).toBeLessThan(100);
            }
        });

        it('are made from an image exactly as tall as the rows they keep', async function() {
            const result = await makeTruncatedImagesAsync(await png(200, 287, testPattern(200, 287, 1)), [180], defaultImageSettings);

            expect(result.images.length).toBe(1);
        });

        it('are skipped for a landscape image', async function() {
            const result = await makeTruncatedImagesAsync(await png(400, 286, testPattern(400, 286, 1)), [180, 100], defaultImageSettings);

            expect(result).toEqual({ skipped: TruncateSkipReason.Landscape });
        });

        it('are skipped for an image shorter than the rows they keep', async function() {
            const result = await makeTruncatedImagesAsync(await png(200, 286, testPattern(200, 286, 1)), [180, 100], defaultImageSettings);

            expect(result).toEqual({ skipped: TruncateSkipReason.TooShort });
        });
    });
});

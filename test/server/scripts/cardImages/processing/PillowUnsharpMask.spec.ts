import type { IRgbImage } from '../../../../../server/scripts/cardImages/processing/RgbImage';
import { gaussianBoxBlurRadius, unsharpMask } from '../../../../../server/scripts/cardImages/processing/PillowUnsharpMask';
import pillowReference from '../fixtures/pillowReference.json';
import { testPattern } from './TestPattern';

describe('Pillow\'s unsharp mask, ported', function() {
    function flatImage(width: number, height: number, value: number): IRgbImage {
        return { width, height, data: Buffer.alloc(width * height * 3, value) };
    }

    // pillowReference.json holds Pillow 13.0.0's output for UnsharpMask(radius=1, percent=50, threshold=10),
    // the Python pipeline's settings, on images of several shapes. The images are built from
    // testPattern, the same formula the script that made the file used.
    for (const reference of pillowReference.unsharpMask) {
        it(`matches Pillow byte for byte on a ${reference.width} × ${reference.height} image`, function() {
            const sharpened = unsharpMask({ width: reference.width, height: reference.height, data: testPattern(reference.width, reference.height, reference.k) });

            expect(sharpened.data.toString('hex')).toBe(reference.expected);
            expect(sharpened.width).toBe(reference.width);
            expect(sharpened.height).toBe(reference.height);
        });
    }

    it('computes the blur radius in single precision, as Pillow\'s C code does', function() {
        expect(gaussianBoxBlurRadius(1, 3)).toBe(Math.fround(0.25000003));
        expect(gaussianBoxBlurRadius(2, 3)).toBe(1.375);
    });

    it('sharpens only differences greater than the threshold, not equal to it', function() {
        const image = flatImage(5, 5, 100);
        image.data.fill(140, (2 * 5 + 2) * 3, (2 * 5 + 2) * 3 + 3);
        const center = (2 * 5 + 2) * 3;

        // At 100 percent with no threshold the output is the input plus its difference from the blur.
        const difference = unsharpMask(image, { radius: 1, percent: 100, threshold: 0 }).data[center] - image.data[center];
        expect(difference).toBeGreaterThan(0);

        expect(unsharpMask(image, { radius: 1, percent: 100, threshold: difference }).data[center]).toBe(140);
        expect(unsharpMask(image, { radius: 1, percent: 100, threshold: difference - 1 }).data[center]).toBe(140 + difference);
    });

    it('clips to black and white rather than wrapping around', function() {
        const image = flatImage(4, 1, 0);
        image.data.fill(255, 6);

        expect(Array.from(unsharpMask(image).data)).toEqual([0, 0, 0, 0, 0, 0, 255, 255, 255, 255, 255, 255]);
    });

    it('leaves a flat image as it is', function() {
        const image = flatImage(6, 4, 77);

        expect(unsharpMask(image).data.equals(image.data)).toBeTrue();
    });
});

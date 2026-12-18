import { scaleToMax } from '../../../../../server/scripts/cardImages/processing/ScaleToMax';
import pillowReference from '../fixtures/pillowReference.json';

describe('Scaling to a longest side', function() {
    // pillowReference.json holds the sizes the Python pipeline's _resize_to_max gave, including sizes
    // whose scaled side lands just below a whole number and so comes out one pixel short.
    for (const reference of pillowReference.scaleToMax) {
        it(`scales ${reference.width} × ${reference.height} to ${reference.expectedWidth} × ${reference.expectedHeight} for a longest side of ${reference.maxDimension}, as Python does`, function() {
            expect(scaleToMax(reference.width, reference.height, reference.maxDimension)).toEqual({ width: reference.expectedWidth, height: reference.expectedHeight });
        });
    }

    it('refuses a size that would leave a side empty', function() {
        expect(() => scaleToMax(1, 1000, 100)).toThrowError('A 1 × 1000 image can\'t be scaled to a longest side of 100: one side would be empty');
    });
});

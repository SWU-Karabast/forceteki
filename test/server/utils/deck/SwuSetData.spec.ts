import { isInPreview, isReleased, ReleaseStage, SwuSetId } from '../../../../server/utils/deck/SwuSetData';
import type { ISwuSet } from '../../../../server/utils/deck/SwuSetData';

describe('SwuSetData', function() {
    function setAt(releaseStage: ReleaseStage): ISwuSet {
        return { id: SwuSetId.IC27, releaseStage, mainline: false };
    }

    describe('isInPreview', function() {
        it('is true for the next set and for sets previewing further out', function() {
            expect(isInPreview(setAt(ReleaseStage.Next))).toBeTrue();
            expect(isInPreview(setAt(ReleaseStage.Future))).toBeTrue();
        });

        it('is false for a released set', function() {
            expect(isInPreview(setAt(ReleaseStage.Released))).toBeFalse();
        });

        it('is true for exactly the stages that are not released', function() {
            for (const stage of Object.values(ReleaseStage)) {
                expect(isInPreview(setAt(stage))).withContext(stage)
                    .toBe(!isReleased(setAt(stage)));
            }
        });
    });
});

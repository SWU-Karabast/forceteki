import { findSwuSet, isInPreview, isReleased, ReleaseStage, SwuSetId } from '../../../../server/utils/deck/SwuSetData';
import type { ISwuSet } from '../../../../server/utils/deck/SwuSetData';

describe('SwuSetData', function() {
    function setAt(releaseStage: ReleaseStage): ISwuSet {
        return { id: SwuSetId.IC27, releaseStage, mainline: false, cardCount: 194 };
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

    describe('findSwuSet', function() {
        it('finds a set by its code in either case', function() {
            expect(findSwuSet('SKY')?.id).toBe(SwuSetId.SKY);
            expect(findSwuSet('sky')?.id).toBe(SwuSetId.SKY);
        });

        it('finds a set that isn\'t in a rotation block', function() {
            expect(findSwuSet('TS26')?.id).toBe(SwuSetId.TS26);
        });

        it('has nothing for a code that isn\'t a set', function() {
            expect(findSwuSet('WAR')).toBeUndefined();
        });
    });
});

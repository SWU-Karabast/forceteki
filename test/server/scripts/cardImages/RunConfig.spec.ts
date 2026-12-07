import { CardImagesUsageError } from '../../../../server/scripts/cardImages/CardImagesErrors';
import { resolveSetConfig } from '../../../../server/scripts/cardImages/RunConfig';

describe('A set\'s config for a run', function() {
    it('is the set\'s config when the command line overrides nothing', function() {
        expect(resolveSetConfig('IBH', {})).toEqual(jasmine.objectContaining({ scanLimit: 110, leaderProbeLimit: 30, extraLeaderNumbers: new Set([53]) }));
    });

    it('takes the scan and leader limits from the command line', function() {
        expect(resolveSetConfig('IC27', { maxAttempts: 20, leaderAttempts: 5 })).toEqual(jasmine.objectContaining({ scanLimit: 20, leaderProbeLimit: 5 }));
    });

    it('refuses a scan limit that would never reach one of the set\'s extra leaders', function() {
        expect(() => resolveSetConfig('IBH', { maxAttempts: 52 })).toThrowError(
            CardImagesUsageError,
            'IBH has extra leader number(s) 53 above its scan limit of 52. Raise the scan limit in CardImageSetConfig.ts, or pass a larger --max-attempts.'
        );
        expect(resolveSetConfig('IBH', { maxAttempts: 53 }).scanLimit).toBe(53);
    });
});

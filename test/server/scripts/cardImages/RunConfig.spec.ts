import { CardImagesUsageError } from '../../../../server/scripts/cardImages/CardImagesErrors';
import { resolveSetConfig } from '../../../../server/scripts/cardImages/RunConfig';

describe('A set\'s config for a run', function() {
    it('is the set\'s config, probing up to its card count, when the command line overrides nothing', function() {
        expect(resolveSetConfig('IBH', {})).toEqual(jasmine.objectContaining({ cardCount: 104, probeLimit: 104, leaderProbeLimit: 30, extraLeaderNumbers: new Set([53]) }));
    });

    it('takes the probe and leader limits from the command line, keeping the card count', function() {
        expect(resolveSetConfig('IC27', { maxAttempts: 20, leaderAttempts: 5 })).toEqual(jasmine.objectContaining({ cardCount: 194, probeLimit: 20, leaderProbeLimit: 5 }));
    });

    it('refuses a --max-attempts above the set\'s card count', function() {
        expect(() => resolveSetConfig('IC27', { maxAttempts: 195 })).toThrowError(
            CardImagesUsageError,
            '--max-attempts 195 is above IC27\'s card count of 194. It can only lower how far probing goes; the card count is in SwuSetData.ts.'
        );
        expect(resolveSetConfig('IC27', { maxAttempts: 194 }).probeLimit).toBe(194);
    });

    it('refuses a --max-attempts that would never reach one of the set\'s extra leaders', function() {
        expect(() => resolveSetConfig('IBH', { maxAttempts: 52 })).toThrowError(
            CardImagesUsageError,
            '--max-attempts 52 stops before IBH\'s extra leader number(s) 53. Pass at least 53, or leave it out.'
        );
        expect(resolveSetConfig('IBH', { maxAttempts: 53 }).probeLimit).toBe(53);
    });
});

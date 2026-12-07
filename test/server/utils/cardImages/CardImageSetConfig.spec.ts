import {
    getCardImageSetConfig,
    getConfiguredCardImageSetCodes,
    isLandscapeDoubleLeader,
    isLeaderCandidate
} from '../../../../server/utils/cardImages/CardImageSetConfig';

describe('CardImageSetConfig', function() {
    it('uses the Python pipeline defaults for a set without special cases', function() {
        const config = getCardImageSetConfig('SOR');

        expect(config.scanLimit).toBe(265);
        expect(config.leaderProbeLimit).toBe(30);
        expect(config.extraLeaderNumbers.size).toBe(0);
        expect(config.landscapeDoubleLeaderNumbers.size).toBe(0);
        expect(config.swudbNumberWidths).toEqual([3]);
    });

    it('has the per-set scan limits', function() {
        expect(getCardImageSetConfig('TS26').scanLimit).toBe(100);
        expect(getCardImageSetConfig('IBH').scanLimit).toBe(110);
        expect(getCardImageSetConfig('HMW').scanLimit).toBe(272);
        expect(getCardImageSetConfig('IC27').scanLimit).toBe(200);
    });

    it('matches set codes case-insensitively', function() {
        expect(getCardImageSetConfig('ic27').scanLimit).toBe(200);
    });

    it('tries two-digit, then one-digit numbers on swudb for TS26', function() {
        expect(getCardImageSetConfig('TS26').swudbNumberWidths).toEqual([2, 1]);
    });

    it('probes numbers up to 30 for a second leader face, plus extra leaders', function() {
        expect(isLeaderCandidate('SOR', 30)).toBeTrue();
        expect(isLeaderCandidate('SOR', 31)).toBeFalse();
        expect(isLeaderCandidate('IBH', 53)).toBeTrue();
        expect(isLeaderCandidate('IBH', 52)).toBeFalse();
    });

    it('knows the leaders whose faces are both landscape', function() {
        expect(isLandscapeDoubleLeader('TWI', 17)).toBeTrue();
        expect(isLandscapeDoubleLeader('TWI', 16)).toBeFalse();
        expect(isLandscapeDoubleLeader('SOR', 17)).toBeFalse();
    });

    it('answers for a config given in place of a set code, such as one with command-line overrides', function() {
        const sor = { ...getCardImageSetConfig('SOR'), leaderProbeLimit: 10, landscapeDoubleLeaderNumbers: new Set([5]) };

        expect(isLeaderCandidate(sor, 10)).toBeTrue();
        expect(isLeaderCandidate(sor, 11)).toBeFalse();
        expect(isLandscapeDoubleLeader(sor, 5)).toBeTrue();
    });

    it('keeps every listed leader within its set scan limit', function() {
        for (const setCode of getConfiguredCardImageSetCodes()) {
            const config = getCardImageSetConfig(setCode);
            const leaders = [...config.extraLeaderNumbers, ...config.landscapeDoubleLeaderNumbers];

            for (const leader of leaders) {
                expect(leader).withContext(`${setCode} leader ${leader}`)
                    .toBeLessThanOrEqual(config.scanLimit);
            }
        }
    });
});

import {
    getCardImageSetConfig,
    getSpecialCaseCardImageSetCodes,
    hasCardImageSetConfig,
    isLandscapeDoubleLeader,
    isLeaderCandidate
} from '../../../../server/utils/cardImages/CardImageSetConfig';
import { SwuSetId } from '../../../../server/utils/deck/SwuSetData';

describe('CardImageSetConfig', function() {
    it('uses the Python pipeline defaults for a set without special cases', function() {
        const config = getCardImageSetConfig('SOR');

        expect(config.leaderProbeLimit).toBe(30);
        expect(config.extraLeaderNumbers.size).toBe(0);
        expect(config.landscapeDoubleLeaderNumbers.size).toBe(0);
        expect(config.swudbNumberWidths).toEqual([3]);
    });

    it('takes each set\'s card count from SwuSetData', function() {
        expect(getCardImageSetConfig('SOR').cardCount).toBe(252);
        expect(getCardImageSetConfig('TS26').cardCount).toBe(84);
        expect(getCardImageSetConfig('HMW').cardCount).toBe(272);
        expect(getCardImageSetConfig('SKY').cardCount).toBe(267);
    });

    it('has a config for every set in SwuSetData', function() {
        for (const id of Object.values(SwuSetId)) {
            expect(hasCardImageSetConfig(id)).withContext(id)
                .toBeTrue();
            expect(getCardImageSetConfig(id).cardCount).withContext(id)
                .toBeGreaterThan(0);
        }
    });

    it('refuses a set that isn\'t in SwuSetData, since it has no card count', function() {
        expect(hasCardImageSetConfig('WAR')).toBeFalse();
        expect(() => getCardImageSetConfig('WAR')).toThrowError(/Set WAR isn't in SwuSetData/);
    });

    it('matches set codes case-insensitively', function() {
        expect(getCardImageSetConfig('ic27').cardCount).toBe(194);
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

    it('has special cases only for sets in SwuSetData, and keeps their leaders within the set\'s card count', function() {
        for (const setCode of getSpecialCaseCardImageSetCodes()) {
            expect(hasCardImageSetConfig(setCode)).withContext(setCode)
                .toBeTrue();

            const config = getCardImageSetConfig(setCode);
            for (const leader of [...config.extraLeaderNumbers, ...config.landscapeDoubleLeaderNumbers]) {
                expect(leader).withContext(`${setCode} leader ${leader}`)
                    .toBeLessThanOrEqual(config.cardCount);
            }
        }
    });
});

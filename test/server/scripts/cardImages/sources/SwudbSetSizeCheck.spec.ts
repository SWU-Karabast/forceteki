import { CardImagesError } from '../../../../../server/scripts/cardImages/CardImagesErrors';
import type { ISwudbPrinting, ISwudbSet } from '../../../../../server/scripts/cardImages/sources/SwudbApi';
import {
    checkRevealedCardNumbers,
    compareSwudbSetSize,
    SetSizeMismatchError,
    SwudbSetSizeComparison
} from '../../../../../server/scripts/cardImages/sources/SwudbSetSizeCheck';
import { getCardImageSetConfig } from '../../../../../server/utils/cardImages/CardImageSetConfig';

describe('Checking a set\'s card count against swudb', function() {
    const sky = getCardImageSetConfig('SKY');

    function swudbSet(code: string, cardCount: number | null, children: ISwudbSet[] = []): ISwudbSet {
        return { code, name: code, cardCount, previewedCount: 0, children };
    }

    function printing(number: number, name: string): ISwudbPrinting {
        return { number, name, frontImagePath: `/cards/SKY/${number}.png`, isFrontPortrait: true, isBackPortrait: false };
    }

    describe('compareSwudbSetSize', function() {
        it('passes when swudb publishes the same count', function() {
            expect(compareSwudbSetSize('SKY', sky, [swudbSet('WAR', null), swudbSet('SKY', 267)])).toBe(SwudbSetSizeComparison.Matches);
        });

        it('finds a set swudb nests under another', function() {
            expect(compareSwudbSetSize('SKY', sky, [swudbSet('ABC', 3, [swudbSet('SKY', 267)])])).toBe(SwudbSetSizeComparison.Matches);
        });

        it('fails the run when swudb publishes a different count, naming both and what to do', function() {
            expect(() => compareSwudbSetSize('SKY', sky, [swudbSet('SKY', 265)])).toThrowMatching((error: unknown) =>
                error instanceof SetSizeMismatchError &&
                error instanceof CardImagesError &&
                error.setCode === 'SKY' &&
                error.message === 'swudb says SKY has 265 cards, but SwuSetData.ts says 267. ' +
                'Check the card count printed on the set\'s cards, and correct SwuSetData.ts if ours is the wrong one.'
            );
        });

        it('has nothing to compare when swudb leaves the count out, as it does for Homeworlds', function() {
            expect(compareSwudbSetSize('HMW', getCardImageSetConfig('HMW'), [swudbSet('HMW', null)])).toBe(SwudbSetSizeComparison.NotPublished);
        });

        it('has nothing to compare when swudb doesn\'t list the set', function() {
            expect(compareSwudbSetSize('SKY', sky, [swudbSet('WAR', null)])).toBe(SwudbSetSizeComparison.NotPublished);
        });
    });

    describe('checkRevealedCardNumbers', function() {
        it('passes when every revealed card is within the count', function() {
            expect(() => checkRevealedCardNumbers({ setCode: 'SKY', cards: [printing(1, 'First'), printing(267, 'Last')], tokens: [] }, sky)).not.toThrow();
        });

        it('fails the run when swudb reveals cards above the count, naming each', function() {
            const setInfo = { setCode: 'SKY', cards: [printing(12, 'Fine'), printing(268, 'Too Far'), printing(270, 'Further')], tokens: [] };

            expect(() => checkRevealedCardNumbers(setInfo, sky)).toThrowError(
                SetSizeMismatchError,
                'swudb reveals SKY card(s) 268 (Too Far), 270 (Further), above the card count of 267 in SwuSetData.ts. ' +
                'Check the card count printed on the set\'s cards, and correct SwuSetData.ts if ours is the wrong one.'
            );
        });
    });
});

import { CardImageOrientation, CardImageSource } from '../../../../server/utils/cardImages/CardImageLabels';
import {
    CardStatusIndexProblem,
    checkCardStatusIndex,
    parseCardStatusIndex
} from '../../../../server/utils/cardImages/CardStatusIndex';
import type { CardStatusIndexCheckResult, ICardStatusIndex, ICardStatusIndexCard } from '../../../../server/utils/cardImages/CardStatusIndex';

describe('CardStatusIndex', function() {
    function card(number: number, overrides: Partial<ICardStatusIndexCard> = {}): ICardStatusIndexCard {
        return {
            number,
            name: `Card ${number}`,
            orientation: CardImageOrientation.Portrait,
            source: CardImageSource.Swudb,
            sourceEtag: `"etag-${number}"`,
            pinned: false,
            mainFileModified: '2026-11-09T17:18:40.000Z',
            ...overrides,
        };
    }

    function index(cards: ICardStatusIndexCard[], overrides: Partial<ICardStatusIndex> = {}): ICardStatusIndex {
        return {
            version: 1,
            set: 'IC27',
            preview: true,
            builtAt: '2026-11-09T17:20:00.000Z',
            cards,
            ...overrides,
        };
    }

    function expectProblem(result: CardStatusIndexCheckResult, problem: CardStatusIndexProblem, detail?: RegExp) {
        expect(result.valid).toBeFalse();
        if (!result.valid) {
            expect(result.problem).toBe(problem);
            if (detail) {
                expect(result.detail).toMatch(detail);
            }
        }
    }

    describe('a valid index', function() {
        it('is accepted', function() {
            const valid = index([card(1), card(22)]);

            expect(checkCardStatusIndex(valid, { setCode: 'IC27' })).toEqual({ valid: true, index: valid });
        });

        it('may have no cards yet', function() {
            expect(checkCardStatusIndex(index([]), { setCode: 'IC27' }).valid).toBeTrue();
        });

        it('may list a card found by probing, with no name or source ETag', function() {
            const probed = card(5, { name: '' });
            delete probed.sourceEtag;

            expect(checkCardStatusIndex(index([probed]), { setCode: 'IC27' }).valid).toBeTrue();
        });

        it('may add cards to the last accepted index', function() {
            const lastGood = index([card(1)]);

            expect(checkCardStatusIndex(index([card(1), card(2)]), { setCode: 'IC27', lastGood }).valid).toBeTrue();
        });

        it('is read from its file text', function() {
            const valid = index([card(1)]);

            expect(parseCardStatusIndex(JSON.stringify(valid), { setCode: 'IC27' })).toEqual({ valid: true, index: valid });
        });
    });

    describe('an index is rejected', function() {
        it('when its file is not JSON', function() {
            expectProblem(parseCardStatusIndex('{"version": 1,', { setCode: 'IC27' }), CardStatusIndexProblem.NotJson);
        });

        it('when it does not match the format', function() {
            const malformed: unknown[] = [
                null,
                'index',
                { ...index([]), cards: undefined },
                index([], { version: 2 as 1 }),
                index([], { set: 'ic27' }),
                index([], { builtAt: 'yesterday' }),
                index([card(0)]),
                index([card(1.5)]),
                index([card(1, { orientation: 'sideways' as CardImageOrientation })]),
                index([card(1, { source: 'dropbox' as CardImageSource })]),
                index([card(1, { pinned: 'false' as unknown as boolean })]),
                index([card(1, { mainFileModified: '2026-11-09' })]),
            ];

            for (const raw of malformed) {
                expectProblem(checkCardStatusIndex(raw, { setCode: 'IC27' }), CardStatusIndexProblem.BadFormat);
            }
        });

        it('with a message that says which field is wrong', function() {
            const raw = index([card(1), card(2, { orientation: 'sideways' as CardImageOrientation })]);

            expectProblem(checkCardStatusIndex(raw, { setCode: 'IC27' }), CardStatusIndexProblem.BadFormat, /cards\.1\.orientation/);
        });

        it('when it is for another set', function() {
            expectProblem(
                checkCardStatusIndex(index([card(1)], { set: 'HMW' }), { setCode: 'IC27' }),
                CardStatusIndexProblem.WrongSet,
                /HMW.*IC27/
            );
        });

        it('when it lists a card more than once', function() {
            expectProblem(
                checkCardStatusIndex(index([card(22), card(1), card(22)]), { setCode: 'IC27' }),
                CardStatusIndexProblem.DuplicateCard,
                /Card 22/
            );
        });

        it('when a card number is above the set\'s card count', function() {
            expect(checkCardStatusIndex(index([card(194)]), { setCode: 'IC27' }).valid).toBeTrue();
            expectProblem(
                checkCardStatusIndex(index([card(195)]), { setCode: 'IC27' }),
                CardStatusIndexProblem.CardNumberOutOfRange,
                /Card 195 is above IC27's card count of 194/
            );
        });

        it('only when it is above that set\'s own card count, however large', function() {
            expect(checkCardStatusIndex(index([card(266), card(267)], { set: 'SKY' }), { setCode: 'SKY' }).valid).toBeTrue();
            expectProblem(
                checkCardStatusIndex(index([card(268)], { set: 'SKY' }), { setCode: 'SKY' }),
                CardStatusIndexProblem.CardNumberOutOfRange
            );
        });

        it('when it drops a card the last accepted index listed', function() {
            const lastGood = index([card(1), card(22), card(38)]);

            expectProblem(
                checkCardStatusIndex(index([card(1), card(38), card(40)]), { setCode: 'IC27', lastGood }),
                CardStatusIndexProblem.CardsMissing,
                /Cards 22 /
            );
        });
    });

    it('accepts dropped cards when the index allows removals', function() {
        const lastGood = index([card(1), card(22)]);
        const withRemoval = index([card(1)], { removalsAllowed: true });

        expect(checkCardStatusIndex(withRemoval, { setCode: 'IC27', lastGood }).valid).toBeTrue();
    });
});

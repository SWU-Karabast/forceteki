import {
    CardImageFace,
    CardImageFormat,
    CardImageLocale,
    CardImageSize,
    cardImageFolder,
    cardImageKey,
    cardImageStem,
    cardMainFileKey,
    cardStatusIndexKey,
    isCardImageSetCode,
    parseCardImageKey,
    parseCardImageStem,
    tokenImageKey,
    tokenMainFileKey
} from '../../../../server/utils/cardImages/CardImageKeys';
import type { ICardImageLocation } from '../../../../server/utils/cardImages/CardImageKeys';

describe('CardImageKeys', function() {
    describe('cardImageStem', function() {
        it('zero-pads card numbers to three digits', function() {
            expect(cardImageStem(1, CardImageFace.Primary)).toBe('001');
            expect(cardImageStem(22, CardImageFace.Primary)).toBe('022');
            expect(cardImageStem(559, CardImageFace.Primary)).toBe('559');
            expect(cardImageStem(1000, CardImageFace.Primary)).toBe('1000');
        });

        it('adds the suffix for each leader face', function() {
            expect(cardImageStem(10, CardImageFace.Base)).toBe('010-base');
            expect(cardImageStem(17, CardImageFace.SecondBase)).toBe('017-base2');
        });

        it('rejects card numbers that are not positive integers', function() {
            for (const cardNumber of [0, -1, 2.5, NaN]) {
                expect(() => cardImageStem(cardNumber, CardImageFace.Primary)).toThrowError(/positive integer/);
            }
        });
    });

    describe('cardImageKey', function() {
        it('builds the path the client loads a card image from', function() {
            const key = cardImageKey({
                setCode: 'IC27',
                locale: CardImageLocale.English,
                format: CardImageFormat.Standard,
                size: CardImageSize.Large,
                cardNumber: 22,
                face: CardImageFace.Primary,
            });

            expect(key).toBe('cards/IC27/en/standard/large/022.webp');
        });

        it('places the locale, format, size and leader face', function() {
            const key = cardImageKey({
                setCode: 'SOR',
                locale: CardImageLocale.French,
                format: CardImageFormat.Truncated,
                size: CardImageSize.Small,
                cardNumber: 10,
                face: CardImageFace.Base,
            });

            expect(key).toBe('cards/SOR/fr/truncated/small/010-base.webp');
        });

        it('rejects set codes that are not upper-case letters and digits', function() {
            for (const setCode of ['ic27', 'IC 27', '', '_tokens']) {
                expect(() => cardImageFolder(setCode, CardImageLocale.English, CardImageFormat.Standard, CardImageSize.Large))
                    .toThrowError(/Set code/);
            }
        });
    });

    describe('cardImageFolder', function() {
        it('is the listing prefix for one locale, format and size of a set', function() {
            expect(cardImageFolder('IC27', CardImageLocale.German, CardImageFormat.Truncated, CardImageSize.Large))
                .toBe('cards/IC27/de/truncated/large/');
        });
    });

    describe('cardMainFileKey', function() {
        it('is the English, standard, large image', function() {
            expect(cardMainFileKey('IC27', 22)).toBe('cards/IC27/en/standard/large/022.webp');
        });

        it('is the -base image for a leader whose faces are both landscape', function() {
            expect(cardMainFileKey('TWI', 17)).toBe('cards/TWI/en/standard/large/017-base.webp');
            expect(cardMainFileKey('TWI', 18)).toBe('cards/TWI/en/standard/large/018.webp');
        });
    });

    describe('tokenImageKey', function() {
        it('keys tokens by their numeric id, with no size split', function() {
            expect(tokenImageKey('3941784506', CardImageLocale.English, CardImageFormat.Standard))
                .toBe('cards/_tokens/en/standard/3941784506.webp');
            expect(tokenImageKey('3941784506', CardImageLocale.Italian, CardImageFormat.Truncated))
                .toBe('cards/_tokens/it/truncated/3941784506.webp');
        });

        it('rejects token ids that are not numeric', function() {
            expect(() => tokenImageKey('T01', CardImageLocale.English, CardImageFormat.Standard)).toThrowError(/numeric/);
        });
    });

    describe('tokenMainFileKey', function() {
        it('is the token\'s English standard image', function() {
            expect(tokenMainFileKey('3941784506')).toBe('cards/_tokens/en/standard/3941784506.webp');
        });
    });

    describe('cardStatusIndexKey', function() {
        it('sits in the set folder', function() {
            expect(cardStatusIndexKey('IC27')).toBe('cards/IC27/index.json');
        });
    });

    describe('parseCardImageKey', function() {
        it('reads back every key cardImageKey builds', function() {
            for (const locale of Object.values(CardImageLocale)) {
                for (const format of Object.values(CardImageFormat)) {
                    for (const size of Object.values(CardImageSize)) {
                        for (const face of Object.values(CardImageFace)) {
                            const location: ICardImageLocation = { setCode: 'TS26', locale, format, size, cardNumber: 7, face };
                            expect(parseCardImageKey(cardImageKey(location))).toEqual(location);
                        }
                    }
                }
            }
        });

        it('returns null for keys that are not card images', function() {
            const notCardImages = [
                'cards/_tokens/en/standard/3941784506.webp',
                'cards/IC27/index.json',
                'cards/ic27/en/standard/large/022.webp',
                'cards/IC27/pt/standard/large/022.webp',
                'cards/IC27/en/plain/large/022.webp',
                'cards/IC27/en/standard/medium/022.webp',
                'cards/IC27/en/standard/large/22.webp',
                'cards/IC27/en/standard/large/0022.webp',
                'cards/IC27/en/standard/large/000.webp',
                'cards/IC27/en/standard/large/022-base3.webp',
                'cards/IC27/en/standard/large/022.png',
                'game/swu-cardback.webp',
            ];

            for (const key of notCardImages) {
                expect(parseCardImageKey(key)).withContext(key)
                    .toBeNull();
            }
        });
    });

    describe('parseCardImageStem', function() {
        it('reads back every stem cardImageStem writes', function() {
            for (const cardNumber of [1, 22, 559, 1000]) {
                for (const face of Object.values(CardImageFace)) {
                    expect(parseCardImageStem(cardImageStem(cardNumber, face))).toEqual({ cardNumber, face });
                }
            }
        });

        it('returns null for stems cardImageStem would never write', function() {
            for (const stem of ['22', '0022', '000', '022-base3', '022-portrait', 'T01', '']) {
                expect(parseCardImageStem(stem)).withContext(stem)
                    .toBeNull();
            }
        });
    });

    describe('isCardImageSetCode', function() {
        it('accepts upper-case letters and digits only', function() {
            expect(isCardImageSetCode('TS26')).toBeTrue();
            expect(isCardImageSetCode('ts26')).toBeFalse();
            expect(isCardImageSetCode('TS-26')).toBeFalse();
            expect(isCardImageSetCode('')).toBeFalse();
        });
    });
});

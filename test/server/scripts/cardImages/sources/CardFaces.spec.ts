import { CardImageFace } from '../../../../../server/utils/cardImages/CardImageKeys';
import { CardImageOrientation } from '../../../../../server/utils/cardImages/CardImageLabels';
import { getCardImageSetConfig } from '../../../../../server/utils/cardImages/CardImageSetConfig';
import { assignCardFaces, swudbPrintingFaces } from '../../../../../server/scripts/cardImages/sources/CardFaces';
import type { ISwudbPrinting } from '../../../../../server/scripts/cardImages/sources/SwudbApi';

describe('Which file each card image is stored as', function() {
    const ic27 = getCardImageSetConfig('IC27');
    const twi = getCardImageSetConfig('TWI');

    describe('from any source', function() {
        it('stores a card with one image as NNN', function() {
            expect(Array.from(assignCardFaces(ic27, 83, 'plain', null))).toEqual([[CardImageFace.Primary, 'plain']]);
        });

        it('stores a leader\'s other face as NNN and its plain image as NNN-base', function() {
            expect(Array.from(assignCardFaces(ic27, 1, 'plain', 'other'))).toEqual([[CardImageFace.Base, 'plain'], [CardImageFace.Primary, 'other']]);
        });

        it('stores a leader with two landscape faces as NNN-base and NNN-base2', function() {
            expect(Array.from(assignCardFaces(twi, 17, 'plain', 'other'))).toEqual([[CardImageFace.Base, 'plain'], [CardImageFace.SecondBase, 'other']]);
        });
    });

    describe('from swudb\'s API', function() {
        function printing(fields: Partial<ISwudbPrinting>): ISwudbPrinting {
            return { number: 1, name: 'Darth Vader', frontImagePath: '/cards/IC27/001.png', isFrontPortrait: false, isBackPortrait: false, ...fields };
        }

        it('records each face\'s orientation', function() {
            const result = swudbPrintingFaces(ic27, 'IC27', printing({ backImagePath: '/cards/IC27/001-back.png', isBackPortrait: true }));

            expect(Array.from(result.faces)).toEqual([
                [CardImageFace.Base, { path: '/cards/IC27/001.png', orientation: CardImageOrientation.Landscape }],
                [CardImageFace.Primary, { path: '/cards/IC27/001-back.png', orientation: CardImageOrientation.Portrait }],
            ]);
            expect(result.configMismatch).toBeUndefined();
        });

        it('stores a base, which is landscape with no back, as NNN', function() {
            const result = swudbPrintingFaces(ic27, 'IC27', printing({ number: 9, name: 'City in the Clouds', frontImagePath: '/cards/IC27/009.png' }));

            expect(Array.from(result.faces)).toEqual([[CardImageFace.Primary, { path: '/cards/IC27/009.png', orientation: CardImageOrientation.Landscape }]]);
            expect(result.configMismatch).toBeUndefined();
        });

        it('agrees with the config about TWI #17', function() {
            const result = swudbPrintingFaces(twi, 'TWI', printing({ number: 17, name: 'Mace Windu', frontImagePath: '/cards/TWI/017.png', backImagePath: '/cards/TWI/017-back.png' }));

            expect(Array.from(result.faces.keys())).toEqual([CardImageFace.Base, CardImageFace.SecondBase]);
            expect(result.configMismatch).toBeUndefined();
        });

        it('notes a leader swudb shows with two landscape faces that the config doesn\'t list, and names the files by the config', function() {
            const result = swudbPrintingFaces(ic27, 'IC27', printing({ backImagePath: '/cards/IC27/001-back.png' }));

            expect(Array.from(result.faces.keys())).toEqual([CardImageFace.Base, CardImageFace.Primary]);
            expect(result.configMismatch).toBe('IC27 #1 (Darth Vader) has two landscape faces on swudb, but CardImageSetConfig doesn\'t list it as a two-landscape-face leader');
        });

        it('notes a leader the config lists with two landscape faces that swudb doesn\'t show that way', function() {
            const result = swudbPrintingFaces(twi, 'TWI', printing({ number: 17, name: 'Mace Windu', backImagePath: '/cards/TWI/017-back.png', isBackPortrait: true }));

            expect(Array.from(result.faces.keys())).toEqual([CardImageFace.Base, CardImageFace.SecondBase]);
            expect(result.configMismatch).toBe('TWI #17 (Mace Windu) is listed in CardImageSetConfig as a two-landscape-face leader, but swudb doesn\'t show two landscape faces');
        });
    });
});

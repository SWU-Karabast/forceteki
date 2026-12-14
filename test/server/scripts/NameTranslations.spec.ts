import path from 'path';

import { Trait } from '../../../server/game/core/Constants';
import { Helpers } from '../../../server/game/core/utils/Helpers';
import { NameType } from '../../../server/utils/cardData/CardDataInterfaces';
import { CardLanguage } from '../../../server/utils/cardData/CardLanguage';
import { UnitTestCardDataGetter } from '../../../server/utils/cardData/UnitTestCardDataGetter';

/* eslint-disable @typescript-eslint/no-require-imports -- the get-cards scripts are plain JS outside the build, run from the repo root */
const { buildNameTranslations, getTranslatedTitles } = require(path.resolve('scripts/nameTranslations.js'));
const { TRAIT_TRANSLATIONS, UNTRANSLATED_TRAITS } = require(path.resolve('scripts/traitTranslations.js'));
/* eslint-enable @typescript-eslint/no-require-imports */

interface ICardOverrides {
    set?: string;
    number?: number;
    traits?: string[];
}

describe('Name translations', function () {
    describe('getTranslatedTitles', function () {
        function cleanFrenchTitle(title: string): string | undefined {
            return getTranslatedTitles({ localizations: { data: [{ attributes: { locale: 'fr', title } }] } }).fr;
        }

        it('reads the title in each language the server lists names in', function () {
            const localizations = { data: [
                { attributes: { locale: 'fr', title: 'Triompher' } },
                { attributes: { locale: 'de', title: 'Bezwingen' } },
                { attributes: { locale: 'ja', title: 'a language the server does not have' } },
                { attributes: { locale: 'es', title: null } },
            ] };

            expect(getTranslatedTitles({ localizations })).toEqual({ fr: 'Triompher', de: 'Bezwingen' });
            expect(getTranslatedTitles({})).toEqual({});
        });

        it('leaves out layout markup and extra spaces', function () {
            expect(cleanFrenchTitle(' Le Chemin<return>de la Force ')).toBe('Le Chemin de la Force');
            expect(cleanFrenchTitle('Le Chemin <return> de\u00a0la Force')).toBe('Le Chemin de la Force');
        });

        it('uses the same quotes and hyphens as the English titles', function () {
            expect(cleanFrenchTitle('Benthic « Deux-Tubes »')).toBe('Benthic "Deux-Tubes"');
            expect(cleanFrenchTitle('Benthic „Deux-Tubes“')).toBe('Benthic "Deux-Tubes"');
            expect(cleanFrenchTitle('L’Ordre')).toBe('L\'Ordre');
            expect(cleanFrenchTitle('C–3PO')).toBe('C-3PO');
        });
    });

    describe('buildNameTranslations', function () {
        let warnings: string[];

        beforeEach(function () {
            warnings = [];
        });

        function card(title: string, french?: string, { set = 'SOR', number = 1, traits = [] }: ICardOverrides = {}) {
            return { title, setId: { set, number }, traits, translatedTitles: french ? { fr: french, de: french, es: french, it: french } : {} };
        }

        function build(officialCards: ReturnType<typeof card>[], cardTitles = [...new Set(officialCards.map(({ title }) => title))]) {
            return buildNameTranslations({
                officialCards,
                cardTitles,
                setOrder: new Map([['SOR', 1], ['SHD', 2]]),
                warn: (message: string) => warnings.push(message),
            });
        }

        it('holds only the names that differ from English', function () {
            expect(build([card('Vanquish', 'Triompher'), card('Wampa', 'Wampa')]).fr.cardTitles).toEqual({ Vanquish: 'Triompher' });
            expect(warnings).toEqual([]);
        });

        it('takes the newest printing of a title that has been translated in more than one way', function () {
            const printings = [
                card('Vanquish', 'older', { set: 'SOR', number: 200 }),
                card('Vanquish', 'newest', { set: 'SHD', number: 20 }),
                card('Vanquish', 'lower in the same set', { set: 'SHD', number: 10 }),
                card('Vanquish', 'unknown set', { set: 'XYZ', number: 300 }),
            ];

            expect(build(printings).fr.cardTitles).toEqual({ Vanquish: 'newest' });
            expect(build(printings.reverse()).fr.cardTitles).toEqual({ Vanquish: 'newest' });
        });

        it('takes an older printing when the newest has no translation', function () {
            const printings = [card('Vanquish', 'Triompher', { set: 'SOR' }), card('Vanquish', undefined, { set: 'SHD' })];

            expect(build(printings).fr.cardTitles).toEqual({ Vanquish: 'Triompher' });
            expect(warnings).toEqual([]);
        });

        it('leaves a preview card in English without a warning, and an official card with one', function () {
            const translations = build([card('Vanquish')], ['Vanquish', 'Preview Card']);

            expect(translations.fr.cardTitles).toEqual({});
            expect(warnings).toContain('left in English because FFG\'s data has no fr title for them: Vanquish');
            expect(warnings.join()).not.toContain('Preview Card');
        });

        it('leaves names in English that would look the same as each other', function () {
            const translations = build([card('Vanquish', 'Vaincre'), card('Defeat', 'Vaincre'), card('Wampa', 'Le Wampa')]);

            expect(translations.fr.cardTitles).toEqual({ Wampa: 'Le Wampa' });
            expect(warnings).toContain('"Vaincre" would be the fr name of both Vanquish and Defeat, so these are left in English');
        });

        it('leaves names in English that clash with a name left in English', function () {
            // the first two clash, which leaves 'Vanquish' in English, which then clashes with the third
            const translations = build([card('Vanquish', 'Vaincre'), card('Defeat', 'Vaincre'), card('Overcome', 'Vanquish')]);

            expect(translations.fr.cardTitles).toEqual({});
        });

        it('warns about an official card\'s trait that is not in the table', function () {
            const translations = build([card('Vanquish', 'Triompher', { traits: ['tactic', 'brand new'] })]);

            expect(translations.fr.traits['Tactic']).toBe('Tactique');
            expect(warnings.length).toBe(1);
            expect(warnings[0]).toContain('the trait "brand new" (on Vanquish) is not in traitTranslations.js');
        });
    });

    describe('the trait table', function () {
        const traitNames = Object.values(Trait).map((trait) => Helpers.titleCase(trait));

        it('uses the names the server lists traits by, each once', function () {
            const tableNames = [...Object.keys(TRAIT_TRANSLATIONS), ...UNTRANSLATED_TRAITS];

            expect(tableNames.filter((name) => !traitNames.includes(name))).toEqual([]);
            expect(new Set(tableNames).size).toBe(tableNames.length);
        });

        it('gives every translated trait a name in every language', function () {
            const languages = Object.values(CardLanguage).filter((language) => language !== CardLanguage.English)
                .sort();

            for (const [trait, translations] of Object.entries(TRAIT_TRANSLATIONS)) {
                expect(Object.keys(translations).sort()).withContext(trait)
                    .toEqual(languages);
            }
        });
    });

    describe('the installed card data', function () {
        const cardDataGetter = new UnitTestCardDataGetter('test/json');
        const traitNames = Object.values(Trait).map((trait) => Helpers.titleCase(trait));

        it('translates card titles and traits, and leaves English and unknown names as they are', function () {
            expect(cardDataGetter.translateName('Vanquish', NameType.CardTitle, CardLanguage.French)).toBe('Triompher');
            expect(cardDataGetter.translateName('Vanquish', NameType.CardTitle, CardLanguage.German)).toBe('Bezwingen');
            expect(cardDataGetter.translateName('Trooper', NameType.Trait, CardLanguage.Italian)).toBe('Soldato');
            expect(cardDataGetter.translateName('Vanquish', NameType.CardTitle, CardLanguage.English)).toBe('Vanquish');
            expect(cardDataGetter.translateName('Not A Card', NameType.CardTitle, CardLanguage.French)).toBe('Not A Card');
        });

        for (const language of Object.values(CardLanguage)) {
            it(`gives every name a different translation in language '${language}'`, function () {
                for (const [type, names] of [[NameType.CardTitle, cardDataGetter.allNonLeaderCardTitles], [NameType.Trait, traitNames]] as const) {
                    expect(new Set(names.map((name) => cardDataGetter.translateName(name, type, language))).size).toBe(names.length);
                }
            });
        }
    });
});

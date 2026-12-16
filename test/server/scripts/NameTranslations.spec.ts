import type { ITitledRecord, IOfficialNames, TranslatedLanguage } from '../../../scripts/cardData/nameTranslations';
import { buildNameTranslations, translatedLanguages } from '../../../scripts/cardData/nameTranslations';
import { Trait } from '../../../server/game/core/Constants';
import { Helpers } from '../../../server/game/core/utils/Helpers';
import { NameType } from '../../../server/utils/cardData/CardDataInterfaces';
import { CardLanguage } from '../../../server/utils/cardData/CardLanguage';
import { UnitTestCardDataGetter } from '../../../server/utils/cardData/UnitTestCardDataGetter';

describe('Name translations', function () {
    describe('buildNameTranslations', function () {
        /** The official data for some cards, newest printing first, and traits, by slug. */
        interface IOfficialData {

            /** `[English title, French title]`, then the official English title if it is not the same as ours. */
            cards?: [string, string, string?][];
            traits?: Record<string, { en: string } & Partial<Record<TranslatedLanguage, string>>>;

            /** The titles the server can offer. Those of the cards if not given. */
            cardTitles?: string[];
        }

        function build({ cards = [], traits = {}, cardTitles = [...new Set(cards.map(([title]) => title))] }: IOfficialData) {
            const records: ITitledRecord[] = cards.map(([title], index) => ({ recordId: `record-${index}`, title }));

            const namesIn = (language: CardLanguage): IOfficialNames => ({
                titles: new Map(cards.map(([title, french, english = title], index) => [`record-${index}`, language === CardLanguage.French ? french : english])),
                traits: new Map(Object.entries(traits).map(([slug, names]) => [slug, names[language] ?? names.en])),
            });
            const officialNames = Object.fromEntries(
                Object.values(CardLanguage).map((language) => [language, namesIn(language)])
            ) as Record<CardLanguage, IOfficialNames>;

            const { nameTranslations, obsolete, notes } = buildNameTranslations({ cardTitles, records, officialNames });
            return { french: nameTranslations[CardLanguage.French], german: nameTranslations[CardLanguage.German], obsolete, notes };
        }

        it('holds only the names that differ from English', function () {
            const { french, german, notes } = build({
                cards: [['Vanquish', 'Triompher'], ['Wampa', 'Wampa']],
                traits: { 'bounty-hunter': { en: 'Bounty Hunter', fr: 'Chasseur De Primes' }, jedi: { en: 'Jedi' } },
            });

            expect(french).toEqual({ cardTitles: { Vanquish: 'Triompher' }, traits: { 'bounty hunter': 'Chasseur De Primes' } });
            expect(german).toEqual({ cardTitles: {}, traits: {} });
            expect(notes).toEqual([]);
        });

        it('takes the newest printing of a title that has been translated in more than one way', function () {
            expect(build({ cards: [['Vanquish', 'newest'], ['Vanquish', 'older']] }).french.cardTitles).toEqual({ Vanquish: 'newest' });
        });

        it('takes an older printing when the newest has not been translated', function () {
            expect(build({ cards: [['Vanquish', 'Vanquish'], ['Vanquish', 'Triompher']] }).french.cardTitles).toEqual({ Vanquish: 'Triompher' });
        });

        it('does not take an official title we have corrected for a translation', function () {
            expect(build({ cards: [['C-3PO', 'C-3P0', 'C-3P0']] }).french.cardTitles).toEqual({});
        });

        it('leaves a preview card in English, and leaves out titles the server does not offer', function () {
            const { french } = build({ cards: [['Not Offered', 'Pas Proposé']], cardTitles: ['Preview Card'] });

            expect(french.cardTitles).toEqual({});
        });

        it('uses the same quotes, hyphens and spaces as the English titles', function () {
            const tidied = (title: string) => build({ cards: [['Vanquish', title]] }).french.cardTitles['Vanquish'];

            expect(tidied('Benthic « Deux-Tubes »')).toBe('Benthic "Deux-Tubes"');
            expect(tidied('Benthic „Deux-Tubes“')).toBe('Benthic "Deux-Tubes"');
            expect(tidied('L’Ordre')).toBe('L\'Ordre');
            expect(tidied('C–3PO')).toBe('C-3PO');
            expect(tidied(' Ribelle\ufeff  dei\u00a0Wroshyr ')).toBe('Ribelle dei Wroshyr');
        });

        it('leaves names in English that would look the same as each other', function () {
            const { french, notes } = build({ cards: [['Vanquish', 'Vaincre'], ['Defeat', 'vaincre'], ['Wampa', 'Le Wampa']] });

            expect(french.cardTitles).toEqual({ Wampa: 'Le Wampa' });
            expect(notes).toEqual(['"Vaincre" would be the fr name of both Vanquish and Defeat, so these are left in English']);
        });

        it('leaves names in English that clash with a name left in English', function () {
            // the first two clash, which leaves 'Vanquish' in English, which then clashes with the third
            const { french } = build({ cards: [['Vanquish', 'Vaincre'], ['Defeat', 'Vaincre'], ['Overcome', 'Vanquish']] });

            expect(french.cardTitles).toEqual({});
        });

        it('translates tokens, which the official data does not have, and reports one it does', function () {
            const withoutToken = build({ cardTitles: ['Battle Droid'] });
            expect(withoutToken.french.cardTitles).toEqual({ 'Battle Droid': 'Droïde de Combat' });
            expect(withoutToken.german.cardTitles).toEqual({ 'Battle Droid': 'Kampfdroide' });
            expect(withoutToken.obsolete).toEqual([]);

            const withToken = build({ cards: [['Battle Droid', 'Officiel']] });
            expect(withToken.french.cardTitles).toEqual({ 'Battle Droid': 'Officiel' });
            expect(withToken.obsolete).toEqual(['nameTranslations: Battle Droid (the official data now has its fr title)']);
        });

        it('corrects a misspelled trait, and reports a correction that is no longer needed', function () {
            const trait = (french: string) => build({ traits: { 'starlight-beacon': { en: 'Starlight Beacon', fr: french } } });
            const corrected = { 'starlight beacon': 'Station du Flambeau Stellaire' };

            const misspelled = trait('Station du Flambeaustellaire');
            expect(misspelled.french.traits).toEqual(corrected);
            expect(misspelled.obsolete).toEqual([]);

            const fixed = trait('Station du Flambeau Stellaire');
            expect(fixed.french.traits).toEqual(corrected);
            expect(fixed.obsolete).toEqual(['nameTranslations: starlight beacon (the official data now has its fr name right)']);
        });
    });

    describe('the installed card data', function () {
        const cardDataGetter = new UnitTestCardDataGetter('test/json');
        const traitNames = Object.values(Trait).map((trait) => Helpers.titleCase(trait));

        it('translates card titles and traits, and leaves English and unknown names as they are', function () {
            expect(cardDataGetter.translateName('Vanquish', NameType.CardTitle, CardLanguage.French)).toBe('Triompher');
            expect(cardDataGetter.translateName('Vanquish', NameType.CardTitle, CardLanguage.German)).toBe('Bezwingen');
            expect(cardDataGetter.translateName('Trooper', NameType.Trait, CardLanguage.Italian)).toBe('Soldato');
            expect(cardDataGetter.translateName('Bounty Hunter', NameType.Trait, CardLanguage.German)).toBe('Kopfgeldjäger');
            expect(cardDataGetter.translateName('Vanquish', NameType.CardTitle, CardLanguage.English)).toBe('Vanquish');
            expect(cardDataGetter.translateName('Not A Card', NameType.CardTitle, CardLanguage.French)).toBe('Not A Card');
        });

        for (const language of translatedLanguages) {
            it(`translates every token whose name is not the same in language '${language}'`, function () {
                const tokenTitles = Object.values(cardDataGetter.tokenData).map(({ title }) => title);
                const untranslated = tokenTitles.filter((title) => cardDataGetter.translateName(title, NameType.CardTitle, language) === title);

                expect(untranslated).toEqual(language === CardLanguage.French ? ['X-Wing'] : []);
            });
        }

        for (const language of Object.values(CardLanguage)) {
            it(`gives every name a different translation in language '${language}'`, function () {
                for (const [type, names] of [[NameType.CardTitle, cardDataGetter.allNonLeaderCardTitles], [NameType.Trait, traitNames]] as const) {
                    expect(new Set(names.map((name) => cardDataGetter.translateName(name, type, language))).size).toBe(names.length);
                }
            });
        }
    });
});

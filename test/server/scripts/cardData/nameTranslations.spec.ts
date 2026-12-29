import type { TraitNameTranslations } from '../../../../card-data/defineCard';
import type { INameTranslationPatches } from '../../../../scripts/cardData/nameTranslations';
import { buildNameTranslations } from '../../../../scripts/cardData/nameTranslations';
import { Trait } from '../../../../server/game/core/Constants';
import { Helpers } from '../../../../server/game/core/utils/Helpers';
import { NameType } from '../../../../server/utils/cardData/CardDataInterfaces';
import { CardLanguage } from '../../../../server/utils/cardData/CardLanguage';
import { UnitTestCardDataGetter } from '../../../../server/utils/cardData/UnitTestCardDataGetter';

describe('Name translations', function () {
    describe('buildNameTranslations', function () {
        interface ISources {

            /** `[title, French title]` of each record, newest printing first. */
            cards?: [string, string?][];
            traitNames?: TraitNameTranslations;
            patches?: Partial<INameTranslationPatches>;

            /** The titles the server can offer. Those of the cards if not given. */
            cardTitles?: string[];
        }

        function build({ cards = [], traitNames = {}, patches = {}, cardTitles = [...new Set(cards.map(([title]) => title))] }: ISources) {
            const { nameTranslations, ...rest } = buildNameTranslations({
                cardTitles,
                records: cards.map(([title, french]) => ({ title, translatedTitles: french == null ? undefined : { fr: french } })),
                traits: Object.values(Trait),
                traitNames,
                patches: { tokenTitleTranslations: {}, traitTranslationCorrections: {}, ...patches },
            });
            return { french: nameTranslations[CardLanguage.French], german: nameTranslations[CardLanguage.German], ...rest };
        }

        it('holds only the names that differ from English', function () {
            const { french, german, clashes } = build({
                cards: [['Vanquish', 'Triompher'], ['Wampa']],
                traitNames: { 'bounty hunter': { fr: 'Chasseur De Primes' }, jedi: { fr: 'JEDI' } },
            });

            expect(french).toEqual({ cardTitles: { Vanquish: 'Triompher' }, traits: { 'bounty hunter': 'Chasseur De Primes' } });
            expect(german).toEqual({ cardTitles: {}, traits: {} });
            expect(clashes).toEqual([]);
        });

        it('takes the newest record\'s translation of a title that has been translated in more than one way', function () {
            expect(build({ cards: [['Vanquish', 'newest'], ['Vanquish', 'older']] }).french.cardTitles).toEqual({ Vanquish: 'newest' });
        });

        it('takes an older record\'s translation when the newest has none', function () {
            expect(build({ cards: [['Vanquish'], ['Vanquish', 'Triompher']] }).french.cardTitles).toEqual({ Vanquish: 'Triompher' });
        });

        it('takes no translation that is the title once tidied, such as a misspelling FFG makes in English too', function () {
            expect(build({ cards: [['C-3PO', 'C–3PO'], ['C-3PO', 'Older']] }).french.cardTitles).toEqual({ 'C-3PO': 'Older' });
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
            const { french, clashes } = build({ cards: [['Vanquish', 'Vaincre'], ['Defeat', 'vaincre'], ['Wampa', 'Le Wampa']] });

            expect(french.cardTitles).toEqual({ Wampa: 'Le Wampa' });
            expect(clashes).toEqual(['"Vaincre" would be the fr name of both Vanquish and Defeat']);
        });

        it('leaves names in English that clash with a name left in English', function () {
            // the first two clash, which leaves 'Vanquish' in English, which then clashes with the third
            const { french } = build({ cards: [['Vanquish', 'Vaincre'], ['Defeat', 'Vaincre'], ['Overcome', 'Vanquish']] });

            expect(french.cardTitles).toEqual({});
        });

        it('translates tokens, which the official data does not have, and reports one it does', function () {
            const tokenTitleTranslations = { 'Battle Droid': { de: 'Kampfdroide', es: 'Droide de combate', fr: 'Droïde de Combat', it: 'Droide da Battaglia' } };

            const withoutToken = build({ cardTitles: ['Battle Droid'], patches: { tokenTitleTranslations } });
            expect(withoutToken.french.cardTitles).toEqual({ 'Battle Droid': 'Droïde de Combat' });
            expect(withoutToken.german.cardTitles).toEqual({ 'Battle Droid': 'Kampfdroide' });
            expect(withoutToken.obsolete).toEqual([]);

            const withToken = build({ cards: [['Battle Droid', 'Officiel']], patches: { tokenTitleTranslations } });
            expect(withToken.french.cardTitles).toEqual({ 'Battle Droid': 'Officiel' });
            expect(withToken.obsolete).toEqual(['nameTranslations: Battle Droid (the official data now has its fr title)']);
        });

        it('corrects a misspelled trait, and reports a correction that is no longer needed', function () {
            const corrections: TraitNameTranslations = { 'starlight beacon': { fr: 'Station du Flambeau Stellaire' } };
            const trait = (french: string) => build({ traitNames: { 'starlight beacon': { fr: french } }, patches: { traitTranslationCorrections: corrections } });

            const misspelled = trait('Station du Flambeaustellaire');
            expect(misspelled.french.traits).toEqual({ 'starlight beacon': 'Station du Flambeau Stellaire' });
            expect(misspelled.obsolete).toEqual([]);

            const fixed = trait('Station du Flambeau Stellaire');
            expect(fixed.french.traits).toEqual({ 'starlight beacon': 'Station du Flambeau Stellaire' });
            expect(fixed.obsolete).toEqual(['nameTranslations: starlight beacon (the official data now has its fr name right)']);
        });

        it('lists a patch for a title or trait no list offers', function () {
            const { unmatched } = build({
                patches: {
                    tokenTitleTranslations: { 'Not A Token': { de: 'a', es: 'b', fr: 'c', it: 'd' } },
                    traitTranslationCorrections: { ['not a trait' as Trait]: { fr: 'Pas un trait' } },
                },
            });

            expect(unmatched).toEqual(['tokenTitleTranslations: Not A Token', 'traitTranslationCorrections: not a trait']);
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

        for (const language of Object.values(CardLanguage).filter((language) => language !== CardLanguage.English)) {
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

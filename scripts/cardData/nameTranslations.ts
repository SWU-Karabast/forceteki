// Builds _nameTranslations.json: what each card title and trait is called in the other languages the cards are printed
// in, for the lists a player names a card or a trait from.

import type { INameTranslationsJson } from '../../server/utils/cardData/CardDataInterfaces';
import { NameType } from '../../server/utils/cardData/CardDataInterfaces';
import { CardLanguage } from '../../server/utils/cardData/CardLanguage';
import { tokenTitleTranslations, traitTranslationCorrections } from '../../card-data/patches/nameTranslations';

/** A language the official data is translated to: every one a player can choose but English. */
export type TranslatedLanguage = `${Exclude<CardLanguage, CardLanguage.English>}`;

export const translatedLanguages = Object.values(CardLanguage)
    .filter((language): language is Exclude<CardLanguage, CardLanguage.English> => language !== CardLanguage.English);

/** The official names in one language. */
export interface IOfficialNames {

    /** Card titles by the id of the card record. A title that has not been translated is in English. */
    titles: Map<string, string>;

    /** Trait names by slug. */
    traits: Map<string, string>;
}

/** A card record whose title can be in a list, with the English title the server knows it by. */
export interface ITitledRecord {
    recordId: string;
    title: string;
}

interface INameTranslationsInput {

    /** Every card title the server can offer in a list, in English. */
    cardTitles: string[];

    /** The official cards with those titles, newest printing first. */
    records: ITitledRecord[];

    /** Official names in every language, English included. */
    officialNames: Record<CardLanguage, IOfficialNames>;
}

interface INameTranslationsResult {
    nameTranslations: INameTranslationsJson;

    /** Entries in patches/nameTranslations.ts that the official data no longer needs. */
    obsolete: string[];

    /** Names that could not be translated and are worth a look. */
    notes: string[];
}

/** Makes every quote in a title the same kind (e.g., 'Benthic "Two Tubes"' instead of 'Benthic “Two Tubes”'). */
export function normalizeQuotes(title: string): string {
    return title
        .replace(/“|”|„/g, '"')
        .replace(/«\s*|\s*»/g, '"')
        .replace(/‘|’/g, '\'');
}

/** Tidies an official translation into text that can be typed and searched for. */
function cleanTranslation(name: string): string {
    return normalizeQuotes(name)
        .replace(/[\u200b\ufeff]/g, '')             // invisible characters in the middle of some names
        .replace(/\s+/g, ' ')
        .replace(/(?<=\S)[‐‑–—](?=\S)/g, '-')       // some hyphens inside names are typeset as dashes ('C–3PO')
        .trim();
}

/**
 * A player picks a name by how it is shown, so two names may not look the same, capitals aside. Any that would are left
 * in English, and since that can clash with another name's translation in turn, this repeats until no translation
 * looks like another name.
 */
function keepDistinct(translations: Map<string, string>, englishNames: string[], onClash: (shown: string, names: string[]) => void) {
    const distinct = new Map(translations);

    for (;;) {
        const namesByShown = new Map<string, string[]>();
        for (const name of englishNames) {
            const shown = (distinct.get(name) ?? name).toLowerCase();
            namesByShown.set(shown, [...(namesByShown.get(shown) ?? []), name]);
        }

        const clashes = [...namesByShown.values()].filter((names) => names.length > 1 && names.some((name) => distinct.has(name)));
        if (clashes.length === 0) {
            return distinct;
        }

        for (const names of clashes) {
            onClash(names.map((name) => distinct.get(name)).find((shown) => shown != null) ?? names[0], names);
            names.forEach((name) => distinct.delete(name));
        }
    }
}

/**
 * The translation of each card title that differs from English. The official data gives the English title where it has
 * no translation, so a title that some printings have translated and others have not takes the newest translation.
 */
function translateTitles(cardTitles: string[], records: ITitledRecord[], english: IOfficialNames, official: IOfficialNames): Map<string, string> {
    const offered = new Set(cardTitles);
    const translations = new Map<string, string>();

    for (const { recordId, title } of records) {
        // compared with the official English title too, which is not ours where nameCorrections.ts has corrected it
        const officialTitle = official.titles.get(recordId);
        if (officialTitle == null || officialTitle === english.titles.get(recordId)) {
            continue;
        }

        const translated = cleanTranslation(officialTitle);
        if (offered.has(title) && !translations.has(title) && translated !== title) {
            translations.set(title, translated);
        }
    }

    return translations;
}

/** Builds the translations. A name left out of them, such as a preview card's, is shown in English. */
export function buildNameTranslations({ cardTitles, records, officialNames }: INameTranslationsInput): INameTranslationsResult {
    const nameTranslations: INameTranslationsJson = {};
    const obsolete: string[] = [];
    const notes: string[] = [];

    // traits are lowercase in the card data
    const englishTraits = new Map([...officialNames[CardLanguage.English].traits].map(([slug, name]) => [slug, name.toLowerCase()]));

    for (const language of translatedLanguages) {
        const noteClash = (shown: string, names: string[]) =>
            notes.push(`"${shown}" would be the ${language} name of both ${names.join(' and ')}, so these are left in English`);

        const titles = translateTitles(cardTitles, records, officialNames[CardLanguage.English], officialNames[language]);
        for (const [title, translations] of Object.entries(tokenTitleTranslations)) {
            if (titles.has(title)) {
                obsolete.push(`nameTranslations: ${title} (the official data now has its ${language} title)`);
            } else if (cardTitles.includes(title) && translations[language] !== title) {
                titles.set(title, translations[language]);
            }
        }

        const traits = new Map<string, string>();
        for (const [slug, trait] of englishTraits) {
            const official = cleanTranslation(officialNames[language].traits.get(slug) ?? trait);
            const correction = traitTranslationCorrections[trait]?.[language];
            if (correction === official) {
                obsolete.push(`nameTranslations: ${trait} (the official data now has its ${language} name right)`);
            }

            const translated = correction ?? official;
            if (translated.toLowerCase() !== trait) {
                traits.set(trait, translated);
            }
        }

        nameTranslations[language] = {
            [NameType.CardTitle]: Object.fromEntries(keepDistinct(titles, cardTitles, noteClash)),
            [NameType.Trait]: Object.fromEntries(keepDistinct(traits, [...englishTraits.values()], noteClash)),
        };
    }

    return { nameTranslations, obsolete, notes };
}

// Builds _nameTranslations.json: what each card title and trait is called in the other languages the cards are printed
// in, for the lists a player names a card or a trait from. Generation (generate.ts) builds it from card-data/: the
// translated titles of the official records, official/traitNames.ts, and patches/nameTranslations.ts.

import type { TraitNameTranslations, TranslatedLanguage, TranslatedNames } from '../../card-data/defineCard';
import { translatedLanguages } from '../../card-data/defineCard';
import type { INameTranslationsJson } from '../../server/utils/cardData/CardDataInterfaces';
import { NameType } from '../../server/utils/cardData/CardDataInterfaces';
import { normalizeTitle } from './cardRecord';

/** An official card record whose title can be in a list. */
export interface ITitledRecord {

    /** The title as the card data has it: corrected if FFG misspells it, with straight quotes. */
    title: string;
    translatedTitles?: TranslatedNames;
}

/** The corrections in card-data/patches/nameTranslations.ts. */
export interface INameTranslationPatches {
    tokenTitleTranslations: Record<string, Record<TranslatedLanguage, string>>;
    traitTranslationCorrections: TraitNameTranslations;
}

export interface INameTranslationsInput {

    /** Every card title the server can offer in a list, in English. */
    cardTitles: string[];

    /** The official records with those titles, newest printing first. */
    records: ITitledRecord[];

    /** Every trait the server can offer, as the card data names it (lower case). */
    traits: string[];

    /** The traits' names in the other languages (official/traitNames.ts). */
    traitNames: TraitNameTranslations;
    patches: INameTranslationPatches;
}

export interface INameTranslationsResult {
    nameTranslations: INameTranslationsJson;

    /** Entries in patches/nameTranslations.ts that the official data no longer needs. */
    obsolete: string[];

    /** Entries in patches/nameTranslations.ts for a name the server does not offer. */
    unmatched: string[];

    /** Names left in English because their translations would look the same. */
    clashes: string[];
}

/**
 * Tidies an official translation into text that can be typed and searched for, with the same quotes, hyphens and
 * spaces as the English titles.
 */
function cleanTranslation(name: string): string {
    return normalizeTitle(name)
        .replace(/„/g, '"')
        .replace(/«\s*|\s*»/g, '"')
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
 * The translation of each card title that differs from English. A title that some records have translated and others
 * have not, or have translated differently, takes the newest record's translation.
 */
function translateTitles(cardTitles: Set<string>, records: ITitledRecord[], language: TranslatedLanguage): Map<string, string> {
    const translations = new Map<string, string>();

    for (const { title, translatedTitles } of records) {
        const official = translatedTitles?.[language];
        if (official == null || !cardTitles.has(title) || translations.has(title)) {
            continue;
        }

        // a record FFG gives a misspelled English title has it in each language too, where it is no translation
        const translated = cleanTranslation(official);
        if (translated !== title) {
            translations.set(title, translated);
        }
    }

    return translations;
}

/** The names, sorted, as the file has them. */
function sortedEntries(names: Map<string, string>): Record<string, string> {
    return Object.fromEntries([...names].sort(([a], [b]) => (a < b ? -1 : 1)));
}

/** Builds the translations. A name left out of them, such as a preview card's, is shown in English. */
export function buildNameTranslations({ cardTitles, records, traits, traitNames, patches }: INameTranslationsInput): INameTranslationsResult {
    const nameTranslations: INameTranslationsJson = {};
    const obsolete: string[] = [];
    const clashes: string[] = [];
    const offeredTitles = new Set(cardTitles);
    const offeredTraits = new Set(traits);

    const unmatched = [
        ...Object.keys(patches.tokenTitleTranslations).filter((title) => !offeredTitles.has(title))
            .map((title) => `tokenTitleTranslations: ${title}`),
        ...Object.keys(patches.traitTranslationCorrections).filter((trait) => !offeredTraits.has(trait))
            .map((trait) => `traitTranslationCorrections: ${trait}`),
    ];

    for (const language of translatedLanguages) {
        const noteClash = (shown: string, names: string[]) =>
            clashes.push(`"${shown}" would be the ${language} name of both ${names.join(' and ')}`);

        const titles = translateTitles(offeredTitles, records, language);
        for (const [title, translations] of Object.entries(patches.tokenTitleTranslations)) {
            if (titles.has(title)) {
                obsolete.push(`nameTranslations: ${title} (the official data now has its ${language} title)`);
            } else if (offeredTitles.has(title) && translations[language] !== title) {
                titles.set(title, translations[language]);
            }
        }

        const translatedTraits = new Map<string, string>();
        for (const trait of traits) {
            const official = traitNames[trait as keyof TraitNameTranslations]?.[language];
            const cleaned = official == null ? null : cleanTranslation(official);
            const correction = patches.traitTranslationCorrections[trait as keyof TraitNameTranslations]?.[language];
            if (correction != null && correction === cleaned) {
                obsolete.push(`nameTranslations: ${trait} (the official data now has its ${language} name right)`);
            }

            const translated = correction ?? cleaned;
            if (translated != null && translated.toLowerCase() !== trait) {
                translatedTraits.set(trait, translated);
            }
        }

        nameTranslations[language] = {
            [NameType.CardTitle]: sortedEntries(keepDistinct(titles, cardTitles, noteClash)),
            [NameType.Trait]: sortedEntries(keepDistinct(translatedTraits, traits, noteClash)),
        };
    }

    return { nameTranslations, obsolete, unmatched, clashes };
}

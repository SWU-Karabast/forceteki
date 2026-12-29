/* eslint no-console:0 */
// Client for the official card database API (starwarsunlimited.com, a Payload CMS backend), and the
// subset of its response shape that the card data build reads.

import axios from 'axios';
import axiosRetry from 'axios-retry';
import type { TranslatedLanguage } from '../../card-data/defineCard';
import { translatedLanguages } from '../../card-data/defineCard';
import { CardLanguage } from '../../server/utils/cardData/CardLanguage';

const apiBaseUrl = 'https://back.starwarsunlimited.com/api';

/** A language as the API names it in `locale` ('en', 'fr', ...). */
type LanguageCode = `${CardLanguage}`;

// The largest page size the listing accepts: the whole card pool is a few pages of this.
const pageSize = 1000;

// A request that gets no answer fails instead of hanging the run (axios has no timeout by default). The largest page
// is about 50 MB, so this is generous; each retry gets its own.
const requestTimeoutMs = 5 * 60 * 1000;

axiosRetry(axios, {
    retries: 3,
    retryDelay: () => (Math.random() * 2000) + 1000, // jitter retry delay by 1 - 3 seconds
    shouldResetTimeout: true,
});

/** The printing types the listing can be filtered by (`card-database/filters` → `printingType`), by their ObjectId. */
export enum PrintingType {

    /** A card's first printing. A reprint the API keeps as a separate card record also has this type. */
    Original = '6abba2785c798b153098e0d9',

    /** A later printing of the same card record. */
    Reprint = '6abba2795c798b153098e0db',
}

/** A related record (aspect, trait, keyword, type, arena), expanded by the `card-database` endpoints. */
export interface IApiRelation {
    id: string;
    slug: string;
    name: string;
}

/** The back face of a card (leaders' deployed side). Every field may be missing. */
export interface IApiCardReverse {
    title?: string | null;
    subtitle?: string | null;
    cost?: number | null;

    /** The deployed side's text box, as HTML (see abilityText.ts). */
    abilityText_html?: string | null;
}

/** A card record: the gameplay data shared by all of a card's printings. */
export interface IApiCard {
    id: string;

    /** Null for a record FFG is still entering, such as a preview leader. */
    cardUID: string | null;
    title: string;
    subtitle: string | null;
    unique: boolean | null;
    cost: number | null;
    power: number | null;
    hp: number | null;
    aspects: IApiRelation[];
    traits: IApiRelation[];
    keywords: IApiRelation[];
    types: IApiRelation[];
    arenas: IApiRelation[];
    // The text boxes come as HTML rendered from the CMS's rich-text editor (see abilityText.ts): the listing stopped
    // serving the editor's own JSON (`abilityText`, `auxiliaryText`) in December 2026. `abilityTextOriginalHtml` and
    // `auxiliaryTextOriginalHtml` are not used: some records lack them, and their icons are image URLs.

    /** The main text box, as HTML. */
    abilityText_html: string | null;

    /** The secondary text box (a leader's Epic Action, a Piloting ability, ...), as HTML. */
    auxiliaryText_html: string | null;
    reverse: IApiCardReverse | null;
}

export interface IApiSet {
    id: string;
    code: string;
    name: string;
    releaseDate: string | null;
}

/** One printing of a card: a set and card number, with its card record nested. */
export interface IApiPrinting {
    id: string;
    cardNumber: number;
    set: IApiSet;
    card: IApiCard;
}

interface IApiPage {
    docs: IApiPrinting[];
    totalDocs: number;
    totalPages: number;
}

/** The listing groups its results into three independently paged lists. */
interface IApiListingResponse {
    leaders: IApiPage;
    bases: IApiPage;
    other: IApiPage;
}

const listingGroups = ['leaders', 'bases', 'other'] as const;

async function fetchListingPageAsync(printingType: PrintingType, page: number, language: LanguageCode): Promise<IApiListingResponse> {
    const response = await axios.get<IApiListingResponse>(`${apiBaseUrl}/card-database/cards`, {
        params: {
            locale: language,
            limit: pageSize,
            page,
            'filters[printingType]': printingType,
        },
        timeout: requestTimeoutMs,
    });

    return response.data;
}

/**
 * Downloads every printing of the given type, in the given language: the API gives a title or text it has not
 * translated in English. The first page says how many more there are; those are fetched in parallel. Throws unless
 * each list arrives whole and non-empty: as many printings as the API says it has.
 */
export async function fetchPrintingsAsync(printingType: PrintingType, language: LanguageCode): Promise<IApiPrinting[]> {
    const firstPage = await fetchListingPageAsync(printingType, 1, language);
    const pageCount = Math.max(...listingGroups.map((group) => firstPage[group].totalPages));

    const remainingPages = await Promise.all(
        Array.from({ length: pageCount - 1 }, (_, index) => fetchListingPageAsync(printingType, index + 2, language))
    );
    const pages = [firstPage, ...remainingPages];

    const shortfalls: string[] = [];
    for (const group of listingGroups) {
        const received = pages.reduce((count, page) => count + page[group].docs.length, 0);
        // no list is ever empty: the API answers a printing type it does not know with zero results
        if (received === 0 || received !== firstPage[group].totalDocs) {
            shortfalls.push(`${group}: received ${received} of ${firstPage[group].totalDocs}`);
        }
    }
    if (shortfalls.length > 0) {
        throw new Error(`The download of printing type ${printingType} in '${language}' is incomplete:\n  ${shortfalls.join('\n  ')}`);
    }

    return pages.flatMap((page) => listingGroups.flatMap((group) => page[group].docs));
}

/** Downloads every printing typed Original or Reprint, in the given language: variants are other art for the same card. */
async function fetchAllPrintingsAsync(language: LanguageCode): Promise<IApiPrinting[]> {
    const printingTypes = [PrintingType.Original, PrintingType.Reprint];
    return (await Promise.all(printingTypes.map((printingType) => fetchPrintingsAsync(printingType, language)))).flat();
}

/** A value the listing can be filtered by: `value` is its slug, and `label` its name in the language asked for. */
interface IApiFilterOption {
    value: string;
    label: string;
}

/** Downloads the name of every trait in the given language, by the trait's slug. Throws if there are none. */
async function fetchTraitNamesAsync(language: LanguageCode): Promise<Record<string, string>> {
    const response = await axios.get<{ traits: IApiFilterOption[] }>(`${apiBaseUrl}/card-database/filters`, {
        params: { locale: language },
        timeout: requestTimeoutMs,
    });

    const traits = response.data.traits ?? [];
    if (traits.length === 0) {
        throw new Error(`The API gave no trait names in '${language}': has it changed how it serves the filters?`);
    }

    return Object.fromEntries(traits.map(({ value, label }) => [value, label]));
}

/** What `fetch-cards` reads from the API, as it saves it (see fetchCards.ts). */
export interface IOfficialResponse {

    /** Every printing, in English. */
    printings: IApiPrinting[];

    /**
     * Each card record's title in each other language, by the record's id (IApiCard.id). The API gives a title it has
     * not translated in English.
     */
    titles: Record<TranslatedLanguage, Record<string, string>>;

    /** Each trait's name in every language, English included, by the trait's slug. */
    traitNames: Record<LanguageCode, Record<string, string>>;
}

/**
 * Downloads every printing in English, then the titles and trait names in each other language. The languages come one
 * at a time, since each is as big a download as the English printings.
 */
export async function fetchOfficialResponseAsync(): Promise<IOfficialResponse> {
    console.log('downloading card printings');
    const printings = await fetchAllPrintingsAsync(CardLanguage.English);

    const titles: Partial<IOfficialResponse['titles']> = {};
    const traitNames: Partial<IOfficialResponse['traitNames']> = { [CardLanguage.English]: await fetchTraitNamesAsync(CardLanguage.English) };
    for (const language of translatedLanguages) {
        console.log(`downloading the card titles and trait names in '${language}'`);
        const localized = await fetchAllPrintingsAsync(language);
        titles[language] = Object.fromEntries(localized.map(({ card }) => [card.id, card.title]));
        traitNames[language] = await fetchTraitNamesAsync(language);
    }

    return { printings, titles: titles as IOfficialResponse['titles'], traitNames: traitNames as IOfficialResponse['traitNames'] };
}

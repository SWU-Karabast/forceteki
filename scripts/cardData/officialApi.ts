/* eslint no-console:0 */
// Client for the official card database API (starwarsunlimited.com, a Payload CMS backend), and the
// subset of its response shape that the card data build reads.

import axios from 'axios';
import axiosRetry from 'axios-retry';
import type { CardLanguage } from '../../server/utils/cardData/CardLanguage';

const apiBaseUrl = 'https://back.starwarsunlimited.com/api';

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

/** A rich-text node from the Lexical editor. Only the fields the text renderer reads are listed. */
export interface ILexicalNode {
    type: string;
    text?: string;
    icon?: string;
    children?: ILexicalNode[];
}

export interface IRichText {
    root: ILexicalNode;
}

/** The back face of a card (leaders' deployed side). Every field may be missing. */
export interface IApiCardReverse {
    title?: string | null;
    subtitle?: string | null;
    cost?: number | null;
    abilityText?: IRichText | null;
}

/** A card record: the gameplay data shared by all of a card's printings. */
export interface IApiCard {
    id: string;
    cardUID: string;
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
    abilityText: IRichText | null;
    auxiliaryText: IRichText | null;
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

async function fetchListingPageAsync(printingType: PrintingType, page: number, language: CardLanguage): Promise<IApiListingResponse> {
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
 * Downloads every printing of the given type. The first page says how many more there are; those are fetched in
 * parallel. Throws unless each list arrives whole and non-empty: as many printings as the API says it has.
 *
 * The API gives a name or text in English where it has no translation.
 */
export async function fetchPrintingsAsync(printingType: PrintingType, language: CardLanguage): Promise<IApiPrinting[]> {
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
        throw new Error(`The download of printing type ${printingType} is incomplete:\n  ${shortfalls.join('\n  ')}`);
    }

    return pages.flatMap((page) => listingGroups.flatMap((group) => page[group].docs));
}

/** A value the listing can be filtered by: `value` is its slug, and `label` its name in the language asked for. */
interface IApiFilterOption {
    value: string;
    label: string;
}

/** Downloads the name of every trait in the given language, by the trait's slug. */
export async function fetchTraitNamesAsync(language: CardLanguage): Promise<Map<string, string>> {
    const response = await axios.get<{ traits: IApiFilterOption[] }>(`${apiBaseUrl}/card-database/filters`, {
        params: { locale: language },
        timeout: requestTimeoutMs,
    });

    if (response.data.traits.length === 0) {
        throw new Error(`The official data has no trait names in '${language}'`);
    }

    return new Map(response.data.traits.map(({ value, label }) => [value, label]));
}

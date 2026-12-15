/* eslint no-console:0 */
// Client for the official card database API (starwarsunlimited.com, a Payload CMS backend), and the
// subset of its response shape that the card data build reads.

import axios from 'axios';
import axiosRetry from 'axios-retry';

const apiBaseUrl = 'https://back.starwarsunlimited.com/api';

// The largest page size the listing accepts: the whole card pool is a few pages of this.
const pageSize = 1000;

axiosRetry(axios, {
    retries: 3,
    retryDelay: () => (Math.random() * 2000) + 1000 // jitter retry delay by 1 - 3 seconds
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
    totalPages: number;
}

/** The listing groups its results into three independently paged lists. */
interface IApiListingResponse {
    leaders: IApiPage;
    bases: IApiPage;
    other: IApiPage;
}

async function fetchListingPageAsync(printingType: PrintingType, page: number): Promise<IApiListingResponse> {
    const response = await axios.get<IApiListingResponse>(`${apiBaseUrl}/card-database/cards`, {
        params: {
            locale: 'en',
            limit: pageSize,
            page,
            'filters[printingType]': printingType,
        },
    });

    return response.data;
}

function printingsOf(response: IApiListingResponse): IApiPrinting[] {
    return [...response.leaders.docs, ...response.bases.docs, ...response.other.docs];
}

/** Downloads every printing of the given type. The first page says how many more there are; those are fetched in parallel. */
export async function fetchPrintingsAsync(printingType: PrintingType): Promise<IApiPrinting[]> {
    const firstPage = await fetchListingPageAsync(printingType, 1);
    const pageCount = Math.max(firstPage.leaders.totalPages, firstPage.bases.totalPages, firstPage.other.totalPages);

    const remainingPages = await Promise.all(
        Array.from({ length: pageCount - 1 }, (_, index) => fetchListingPageAsync(printingType, index + 2))
    );

    return [firstPage, ...remainingPages].flatMap(printingsOf);
}

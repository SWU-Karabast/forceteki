import { z } from 'zod';
import type { CardImageLocale } from '../../../utils/cardImages/CardImageKeys';
import { cardImageSourceUrls, ffgPageSize } from '../CardImagesOptions';
import type { SourceHttp } from './SourceHttp';
import { SourceRequestError } from './SourceHttp';
import type { SourceImageResult } from './SourceImage';
import { readImageResponse } from './SourceImage';

/**
 * The FFG card database, the source of localized card images (and, with `--ffg-en-fallback`, of
 * English images swudb doesn't have yet). It is read as the Python script reads it.
 */

/** A card's art URLs on FFG. A leader has both; FFG's `artBack` is the leader side, swudb's plain image is the unit side. */
export interface IFfgCardArt {
    frontUrl: string;
    backUrl?: string;
}

/** A set's cards in one locale, keyed by card number. */
export interface IFfgSetIndex {
    setCode: string;
    locale: CardImageLocale;
    cards: ReadonlyMap<number, IFfgCardArt>;

    /** False when a page couldn't be read; the index then holds only the pages before it. */
    complete: boolean;

    /** Why the index is incomplete. */
    warning?: string;
}

/** The FFG database answered a token lookup with something other than a usable answer. */
export class FfgRequestError extends Error {
    public constructor(message: string) {
        super(message);
        this.name = 'FfgRequestError';
    }
}

const artSchema = z.object({
    data: z.object({ attributes: z.object({ url: z.string() }) }).nullable(),
}).nullish();

/** An entry's fields the tool reads. Entries are read leniently: one that doesn't match is skipped, as in the Python script. */
const cardEntrySchema = z.object({
    attributes: z.object({
        cardNumber: z.number().int(),
        variantOf: z.object({ data: z.unknown() }).nullish(),
        type: z.object({
            data: z.object({ attributes: z.object({ value: z.string() }).nullish() }).nullish(),
        }).nullish(),
        artFront: artSchema,
        artBack: artSchema,
    }),
});

const pageSchema = z.object({
    data: z.array(z.unknown()),
    meta: z.object({
        pagination: z.object({ pageCount: z.number().int() }).partial()
            .optional(),
    }).optional(),
});

const tokenEntryTypeValue = 'Token';

export class FfgClient {
    private readonly http: SourceHttp;
    private readonly apiUrl: string;
    private readonly indexes = new Map<string, Promise<IFfgSetIndex>>();

    public constructor(http: SourceHttp, apiUrl: string = cardImageSourceUrls.ffgApi) {
        this.http = http;
        this.apiUrl = apiUrl;
    }

    /**
     * The set's original printings in a locale, read 100 per page and kept for the rest of the run.
     * Variants (anything with `variantOf`: Hyperspace, Showcase, promos, token versions of upgrades)
     * are skipped, since variant numbering restarts at 1 and would overwrite the real cards, and so
     * are Token-typed entries such as LOF's Force token. A page that can't be read ends the index
     * early with a warning, as in the Python script; missing locale images get English copies.
     */
    public getSetIndexAsync(setCode: string, locale: CardImageLocale): Promise<IFfgSetIndex> {
        const cacheKey = `${setCode}/${locale}`;
        let index = this.indexes.get(cacheKey);
        if (!index) {
            index = this.readSetIndexAsync(setCode, locale);
            this.indexes.set(cacheKey, index);
        }
        return index;
    }

    /**
     * A token's art URL in a locale, looked up by its numeric id (FFG's `cardUid`), or `null` if FFG
     * has no art for it in that locale.
     */
    public async getTokenArtUrlAsync(tokenId: string, locale: CardImageLocale): Promise<string | null> {
        const url = `${this.apiUrl}?filters[cardUid][$eq]=${tokenId}&locale=${locale}`;
        const response = await this.http.getAsync(url, { accept: 'application/json' });
        if (response.status !== 200) {
            throw new FfgRequestError(`FFG's card database answered HTTP ${response.status} for token ${tokenId} (${locale})`);
        }

        const page = pageSchema.safeParse(parseJson(response.body));
        if (!page.success) {
            throw new FfgRequestError(`FFG's card database answered token ${tokenId} (${locale}) with something other than a card list`);
        }

        const entry = cardEntrySchema.safeParse(page.data.data[0]);
        return entry.success ? entry.data.attributes.artFront?.data?.attributes.url ?? null : null;
    }

    /** An image from FFG's CDN. */
    public async getImageAsync(url: string): Promise<SourceImageResult> {
        return readImageResponse(await this.http.getAsync(url));
    }

    private async readSetIndexAsync(setCode: string, locale: CardImageLocale): Promise<IFfgSetIndex> {
        const cards = new Map<number, IFfgCardArt>();
        for (let page = 1, pageCount = 1; page <= pageCount; page++) {
            const url = `${this.apiUrl}?filters[expansion][code]=${setCode}&locale=${locale}&pagination[page]=${page}&pagination[pageSize]=${ffgPageSize}`;
            const pageResult = await this.readPageAsync(url, cards);
            if (typeof pageResult === 'string') {
                return {
                    setCode, locale, cards, complete: false,
                    warning: `The FFG index for ${setCode} (${locale}) stopped at page ${page}: ${pageResult}. Cards on later pages get English copies for now.`,
                };
            }
            pageCount = pageResult.pageCount;
        }

        return { setCode, locale, cards, complete: true };
    }

    /** Adds a page's cards to the index. Returns the page count, or why the page couldn't be read. */
    private async readPageAsync(url: string, cards: Map<number, IFfgCardArt>): Promise<{ pageCount: number } | string> {
        let body: Buffer;
        try {
            const response = await this.http.getAsync(url, { accept: 'application/json' });
            if (response.status !== 200) {
                return `HTTP ${response.status}`;
            }
            body = response.body;
        } catch (error) {
            if (error instanceof SourceRequestError) {
                return error.message;
            }
            throw error;
        }

        const page = pageSchema.safeParse(parseJson(body));
        if (!page.success) {
            return 'the answer is not a card list';
        }

        for (const rawEntry of page.data.data) {
            const entry = cardEntrySchema.safeParse(rawEntry);
            if (!entry.success) {
                continue;
            }

            const card = entry.data.attributes;
            const isVariant = card.variantOf?.data != null;
            const isToken = card.type?.data?.attributes?.value === tokenEntryTypeValue;
            const frontUrl = card.artFront?.data?.attributes.url;
            if (isVariant || isToken || !frontUrl) {
                continue;
            }

            const art: IFfgCardArt = { frontUrl };
            const backUrl = card.artBack?.data?.attributes.url;
            if (backUrl) {
                art.backUrl = backUrl;
            }
            cards.set(card.cardNumber, art);
        }

        return { pageCount: page.data.meta?.pagination?.pageCount ?? 1 };
    }
}

function parseJson(body: Buffer): unknown {
    try {
        return JSON.parse(body.toString('utf8'));
    } catch {
        return undefined;
    }
}

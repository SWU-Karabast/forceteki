import { z } from 'zod';
import { describeZodIssues } from '../../../utils/ZodIssues';

/**
 * swudb's undocumented JSON API, which its own pages use. We can't coordinate with swudb, so
 * responses are checked strictly: a field that goes missing or changes type fails with a
 * {@link SwudbApiError} that names the call and the field, instead of the tool quietly
 * misreading the response. Fields the tool doesn't read may come and go freely.
 *
 * Shapes as of 2026-12 (see the fixtures in the specs):
 * - `GET /getAllSets`: every set, with token and organized-play sets nested under `children`.
 *   `previewedCount` counts every printing (IC27: 568 for its 194 cards), and `cardCount` is the
 *   printed set size or null.
 * - `POST /getSetInfo` `{ expansionAbbreviation, fullSet: false }`: the revealed printings in groups
 *   (Normal, Hyperspace, Hyperfoil, Showcase, Promo). Card numbers are strings (`"001"`, or `"T01"`
 *   for a token), image paths are relative to swudb's image root, and `backImagePath` is empty for
 *   a card with one face.
 */

export enum SwudbApiEndpoint {
    GetAllSets = 'getAllSets',
    GetSetInfo = 'getSetInfo',
}

/** What went wrong with a call to swudb's API. */
export enum SwudbApiProblem {

    /** Every attempt failed: a 5xx answer, a network failure or a timeout. */
    Unreachable = 'unreachable',

    /** swudb answered with a status other than 200. */
    HttpStatus = 'httpStatus',
    NotJson = 'notJson',

    /** A field the tool reads is missing or has changed type. */
    ShapeChanged = 'shapeChanged',

    /** The response is for a different set than the one asked for. */
    WrongSet = 'wrongSet',

    /** The set has no Normal group, so there is no list of its cards. */
    NoNormalGroup = 'noNormalGroup',

    /** A card number is neither a number nor a token's `T` number. */
    BadCardNumber = 'badCardNumber',

    /** A card number appears twice in the Normal group. */
    DuplicateCard = 'duplicateCard',
}

export class SwudbApiError extends Error {
    public readonly endpoint: SwudbApiEndpoint;
    public readonly problem: SwudbApiProblem;
    public readonly setCode?: string;

    public constructor(endpoint: SwudbApiEndpoint, problem: SwudbApiProblem, detail: string, setCode?: string) {
        super(`swudb's ${endpoint} API${setCode ? ` (${setCode})` : ''} ${detail}`);
        this.name = 'SwudbApiError';
        this.endpoint = endpoint;
        this.problem = problem;
        this.setCode = setCode;
    }
}

const imagePathSchema = z.string().refine((path) => path.startsWith('/'), 'must be a path starting with /');

/** A set in the `getAllSets` response. Declared by hand because the schema refers to itself (`children`). */
interface ISwudbSetResponse {
    expansionAbbreviation: string;
    expansionName: string;

    /** Required in the response, but optional here: without strict null checks, zod types a nullable field as optional. */
    cardCount?: number | null;
    previewedCount: number;
    children: ISwudbSetResponse[];
}

const swudbSetSchema: z.ZodType<ISwudbSetResponse> = z.object({
    expansionAbbreviation: z.string(),
    expansionName: z.string(),
    cardCount: z.number().int()
        .nullable(),
    previewedCount: z.number().int(),
    get children() {
        return z.array(swudbSetSchema);
    },
});

export const getAllSetsResponseSchema = z.array(swudbSetSchema);

const printingSchema = z.object({
    cardName: z.string(),
    cardNumber: z.string(),
    frontImagePath: imagePathSchema,
    backImagePath: z.string().refine((path) => path === '' || path.startsWith('/'), 'must be empty or a path starting with /'),
    isFrontPortrait: z.boolean(),
    isBackPortrait: z.boolean(),
});

export const getSetInfoResponseSchema = z.object({
    expansionAbbreviation: z.string(),
    printingGroups: z.array(z.object({
        header: z.string(),
        printings: z.array(printingSchema),
    })),
});

export type GetSetInfoResponse = z.infer<typeof getSetInfoResponseSchema>;

/** A set as `getAllSets` lists it. */
export interface ISwudbSet {
    code: string;
    name: string;

    /** The printed set size, when swudb knows it. */
    cardCount: number | null;

    /** How many printings of the set swudb shows, counting variants and promos. */
    previewedCount: number;

    /** Token and organized-play sets that belong to this one. */
    children: ISwudbSet[];
}

/** A card's normal printing, as `getSetInfo` lists it. */
export interface ISwudbPrinting {
    number: number;

    /** The card's title, without its subtitle. */
    name: string;

    /** The plain image, relative to swudb's image root, such as `/cards/IC27/001.png`. */
    frontImagePath: string;

    /** A leader's other face; absent for a card with one face. */
    backImagePath?: string;
    isFrontPortrait: boolean;
    isBackPortrait: boolean;
}

/** A token in a set's Normal group, such as `T01`. */
export interface ISwudbTokenPrinting {
    swudbId: string;
    name: string;
    frontImagePath: string;
}

/** The revealed cards of a set, from its Normal group. */
export interface ISwudbSetInfo {
    setCode: string;
    cards: ISwudbPrinting[];
    tokens: ISwudbTokenPrinting[];
}

/** Validates a parsed response, raising a {@link SwudbApiError} that lists the fields that changed. */
export function checkSwudbResponse<T>(schema: z.ZodType<T>, raw: unknown, endpoint: SwudbApiEndpoint, setCode?: string): T {
    const parsed = schema.safeParse(raw);
    if (!parsed.success) {
        throw new SwudbApiError(endpoint, SwudbApiProblem.ShapeChanged, `changed shape: ${describeZodIssues(parsed.error.issues)}`, setCode);
    }

    return parsed.data;
}

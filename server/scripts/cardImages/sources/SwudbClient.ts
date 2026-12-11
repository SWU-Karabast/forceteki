import type { CardImageFace } from '../../../utils/cardImages/CardImageKeys';
import type { ICardImageSetConfig } from '../../../utils/cardImages/CardImageSetConfig';
import { isLeaderCandidate } from '../../../utils/cardImages/CardImageSetConfig';
import { cardImageSourceUrls } from '../CardImagesOptions';
import { assignCardFaces } from './CardFaces';
import type { IDownloadedImage, SourceImageResult } from './SourceImage';
import { readImageResponse } from './SourceImage';
import type { ISourceResponse, SourceHttp } from './SourceHttp';
import { SourceRequestError } from './SourceHttp';
import type { ISwudbPrinting, ISwudbSet, ISwudbSetInfo } from './SwudbApi';
import {
    checkSwudbResponse,
    getAllSetsResponseSchema,
    getSetInfoResponseSchema,
    SwudbApiEndpoint,
    SwudbApiError,
    SwudbApiProblem
} from './SwudbApi';

/** A card found by probing image URLs, with its images keyed by the file each is stored as. */
export interface IProbedCard {
    cardNumber: number;
    faces: Map<CardImageFace, IDownloadedImage>;
}

/** A token's English image, or `null` if no candidate URL had one, with the URLs tried for the error message. */
export interface ITokenImageResult {
    image: IDownloadedImage | null;
    triedUrls: string[];
}

export interface ISwudbUrls {

    /** swudb's image root; image paths are relative to it. */
    images: string;

    /** The root of swudb's JSON API. */
    api: string;
}

const normalGroupHeader = 'Normal';
const leaderFaceSuffixes = ['-portrait', '-back'];
const cardNumberPattern = /^\d+$/;
const tokenNumberPattern = /^T\d+$/i;
const maxSnippetLength = 80;

/** swudb, the source of English card images and of the list of revealed cards. */
export class SwudbClient {
    private readonly http: SourceHttp;
    private readonly urls: ISwudbUrls;

    public constructor(http: SourceHttp, urls: ISwudbUrls = { images: cardImageSourceUrls.swudbImages, api: cardImageSourceUrls.swudbApi }) {
        this.http = http;
        this.urls = urls;
    }

    /** Every set swudb lists, with how many printings of each it shows. */
    public async getAllSetsAsync(): Promise<ISwudbSet[]> {
        const raw = await this.callApiAsync(SwudbApiEndpoint.GetAllSets, undefined, () => this.http.getAsync(`${this.urls.api}/getAllSets`, { accept: 'application/json' }));
        return checkSwudbResponse(getAllSetsResponseSchema, raw, SwudbApiEndpoint.GetAllSets).map(function toSet(set): ISwudbSet {
            return {
                code: set.expansionAbbreviation,
                name: set.expansionName,
                cardCount: set.cardCount,
                previewedCount: set.previewedCount,
                children: set.children.map(toSet),
            };
        });
    }

    /**
     * The set's revealed cards and tokens, from its Normal group; variant printings are left out.
     * A set with no printings at all (nothing revealed yet) has no cards.
     */
    public async getSetInfoAsync(setCode: string): Promise<ISwudbSetInfo> {
        const endpoint = SwudbApiEndpoint.GetSetInfo;
        const raw = await this.callApiAsync(endpoint, setCode, () => this.http.postJsonAsync(`${this.urls.api}/getSetInfo`, { expansionAbbreviation: setCode, fullSet: false }));
        const response = checkSwudbResponse(getSetInfoResponseSchema, raw, endpoint, setCode);

        if (response.expansionAbbreviation.toUpperCase() !== setCode.toUpperCase()) {
            throw new SwudbApiError(endpoint, SwudbApiProblem.WrongSet, `answered for set ${response.expansionAbbreviation}`, setCode);
        }

        const setInfo: ISwudbSetInfo = { setCode, cards: [], tokens: [] };
        if (response.printingGroups.length === 0) {
            return setInfo;
        }

        const normalGroup = response.printingGroups.find((group) => group.header === normalGroupHeader);
        if (!normalGroup) {
            const headers = response.printingGroups.map((group) => group.header).join(', ');
            throw new SwudbApiError(endpoint, SwudbApiProblem.NoNormalGroup, `has no ${normalGroupHeader} group (groups: ${headers})`, setCode);
        }

        for (const printing of normalGroup.printings) {
            const number = printing.cardNumber.trim();
            const name = printing.cardName.trim();
            if (tokenNumberPattern.test(number)) {
                setInfo.tokens.push({ swudbId: number.toUpperCase(), name, frontImagePath: printing.frontImagePath });
                continue;
            }

            if (!cardNumberPattern.test(number) || Number(number) < 1) {
                throw new SwudbApiError(endpoint, SwudbApiProblem.BadCardNumber, `lists a card number the tool doesn't recognize: '${printing.cardNumber}' (${name})`, setCode);
            }

            if (setInfo.cards.some((card) => card.number === Number(number))) {
                throw new SwudbApiError(endpoint, SwudbApiProblem.DuplicateCard, `lists card ${Number(number)} more than once`, setCode);
            }

            const card: ISwudbPrinting = {
                number: Number(number),
                name,
                frontImagePath: printing.frontImagePath,
                isFrontPortrait: printing.isFrontPortrait,
                isBackPortrait: printing.isBackPortrait,
            };

            if (printing.backImagePath !== '') {
                card.backImagePath = printing.backImagePath;
            }

            setInfo.cards.push(card);
        }

        setInfo.cards.sort((a, b) => a.number - b.number);
        return setInfo;
    }

    /**
     * An image, by its path under swudb's image root (as the API gives it, such as `/cards/IC27/001.png`).
     * With the ETag of the copy already held, an unchanged image answers "not modified".
     */
    public async getImageAsync(imagePath: string, ifNoneMatch?: string): Promise<SourceImageResult> {
        const response = await this.http.getAsync(this.imageUrl(imagePath), { ifNoneMatch });
        return readImageResponse(response);
    }

    /**
     * Finds a card by probing image URLs, as the Python script does when there is no list of cards:
     * the plain image at each of the set's number widths in turn, then, for a leader candidate, its
     * other face (`-portrait`, then `-back`), trying first the width that found the plain image.
     * @returns `null` if the set has no image for the card number.
     */
    public async probeCardAsync(setCode: string, config: ICardImageSetConfig, cardNumber: number): Promise<IProbedCard | null> {
        let plainImage: IDownloadedImage | null = null;
        let plainWidth = 0;
        for (const width of config.swudbNumberWidths) {
            const result = await this.getImageAsync(this.cardImagePath(setCode, cardNumber, width, ''));
            if (result.image) {
                plainImage = result.image;
                plainWidth = width;
                break;
            }
        }

        if (!plainImage) {
            return null;
        }

        const otherFace = isLeaderCandidate(config, cardNumber)
            ? await this.findLeaderFaceAsync(setCode, cardNumber, [plainWidth, ...config.swudbNumberWidths.filter((width) => width !== plainWidth)])
            : null;

        return { cardNumber, faces: assignCardFaces(config, cardNumber, plainImage, otherFace) };
    }

    /**
     * A token's English image. swudb has kept tokens in different places over time, so this tries,
     * in order: `T{SET}/T01.png`, `T{SET}/01.png` (both used by older sets, which have a separate
     * token set), and `{SET}/T01.png`, where IC27's tokens are.
     */
    public async getTokenImageAsync(setCode: string, swudbId: string): Promise<ITokenImageResult> {
        const paths = [`/cards/T${setCode}/${swudbId}.png`];
        const withoutPrefix = swudbId.replace(/^[Tt]+/, '');
        if (withoutPrefix !== '' && withoutPrefix !== swudbId) {
            paths.push(`/cards/T${setCode}/${withoutPrefix}.png`);
        }
        paths.push(`/cards/${setCode}/${swudbId}.png`);

        const triedUrls: string[] = [];
        for (const path of paths) {
            triedUrls.push(this.imageUrl(path));
            const result = await this.getImageAsync(path);
            if (result.image) {
                return { image: result.image, triedUrls };
            }
        }

        return { image: null, triedUrls };
    }

    private async findLeaderFaceAsync(setCode: string, cardNumber: number, widths: readonly number[]): Promise<IDownloadedImage | null> {
        for (const width of widths) {
            for (const suffix of leaderFaceSuffixes) {
                const result = await this.getImageAsync(this.cardImagePath(setCode, cardNumber, width, suffix));
                if (result.image) {
                    return result.image;
                }
            }
        }

        return null;
    }

    private cardImagePath(setCode: string, cardNumber: number, width: number, suffix: string): string {
        return `/cards/${setCode}/${String(cardNumber).padStart(width, '0')}${suffix}.png`;
    }

    private imageUrl(imagePath: string): string {
        return this.urls.images + imagePath;
    }

    /** Makes an API call and parses its JSON, turning every way it can fail into a {@link SwudbApiError}. */
    private async callApiAsync(endpoint: SwudbApiEndpoint, setCode: string | undefined, request: () => Promise<ISourceResponse>): Promise<unknown> {
        let response: ISourceResponse;
        try {
            response = await request();
        } catch (error) {
            if (error instanceof SourceRequestError) {
                throw new SwudbApiError(endpoint, SwudbApiProblem.Unreachable, `couldn't be reached: ${error.message}`, setCode);
            }
            throw error;
        }

        if (response.status !== 200) {
            throw new SwudbApiError(endpoint, SwudbApiProblem.HttpStatus, `answered HTTP ${response.status}`, setCode);
        }

        const text = response.body.toString('utf8');
        try {
            return JSON.parse(text);
        } catch {
            const snippet = text.length > maxSnippetLength ? `${text.slice(0, maxSnippetLength)}…` : text;
            throw new SwudbApiError(endpoint, SwudbApiProblem.NotJson, `didn't answer with JSON (${response.contentType ?? 'no content type'}): ${JSON.stringify(snippet)}`, setCode);
        }
    }
}

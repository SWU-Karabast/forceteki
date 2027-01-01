import { Contract } from '../../game/core/utils/Contract';
import { EnumHelpers } from '../../game/core/utils/EnumHelpers';
import { isLandscapeDoubleLeader } from './CardImageSetConfig';

/**
 * The S3 key layout for card images and the per-set card-status index. The card-image tool writes
 * these keys and the game server reads the index, so both build and parse keys only through this
 * module. The client builds the same card image paths in forceteki-client's `s3Utils.ts`.
 *
 * ```
 * cards/{SET}/{locale}/{format}/{size}/{stem}.webp   a card image, e.g. cards/IC27/en/standard/large/022.webp
 * cards/_tokens/{locale}/{format}/{tokenId}.webp     a token image (tokens have no size split)
 * cards/{SET}/index.json                             the set's card-status index
 * ```
 */

export enum CardImageLocale {
    English = 'en',
    French = 'fr',
    German = 'de',
    Spanish = 'es',
    Italian = 'it',
}

export enum CardImageFormat {
    Standard = 'standard',

    /** The top and bottom of the card joined together, shown for cards in play. */
    Truncated = 'truncated',
}

export enum CardImageSize {
    Large = 'large',
    Small = 'small',
}

/**
 * Which image of a card a file holds, as encoded in the suffix of its file stem. The naming follows
 * the Python pipeline and the client's URL builder, so it must not change without both.
 */
export enum CardImageFace {

    /** `NNN`: the card's image. For a leader, the face swudb serves as `-portrait` or `-back`. */
    Primary = 'primary',

    /** `NNN-base`: a leader's other face, which swudb serves as the plain `NNN` image. */
    Base = 'base',

    /** `NNN-base2`: the second face of a leader whose faces are both landscape (no `NNN` file). */
    SecondBase = 'secondBase',
}

/** Where one card image lives: the parts its S3 key is built from. */
export interface ICardImageLocation {
    setCode: string;
    locale: CardImageLocale;
    format: CardImageFormat;
    size: CardImageSize;
    cardNumber: number;
    face: CardImageFace;
}

const cardImagesRoot = 'cards';
const tokenFolder = '_tokens';
const indexFileName = 'index.json';
const imageExtension = '.webp';

const faceSuffixes = new Map<CardImageFace, string>([
    [CardImageFace.Primary, ''],
    [CardImageFace.Base, '-base'],
    [CardImageFace.SecondBase, '-base2'],
]);

const setCodePattern = /^[A-Z0-9]+$/;
const tokenIdPattern = /^\d+$/;
const cardImageKeyPattern = /^cards\/([A-Z0-9]+)\/([a-z]+)\/([a-z]+)\/([a-z]+)\/([^/]+)\.webp$/;
const cardImageStemPattern = /^(\d{3,})(-base2|-base)?$/;

/** True if a string is a set code as it appears in image paths: upper-case letters and digits, such as `IC27`. */
export function isCardImageSetCode(setCode: string): boolean {
    return setCodePattern.test(setCode);
}

/** The file stem for a card image, such as `022`, `022-base` or `022-base2`. */
export function cardImageStem(cardNumber: number, face: CardImageFace): string {
    Contract.assertTrue(Number.isInteger(cardNumber) && cardNumber >= 1, `Card number must be a positive integer, got ${cardNumber}`);
    return String(cardNumber).padStart(3, '0') + faceSuffixes.get(face);
}

/** The card and face a file stem names. */
export interface ICardImageStemParts {
    cardNumber: number;
    face: CardImageFace;
}

/**
 * Reads a file stem such as `022`, `022-base` or `022-base2` back into its card number and face, or
 * returns `null` for a stem that isn't written exactly as {@link cardImageStem} writes it (such as
 * `22` or `0022` for card 22).
 */
export function parseCardImageStem(stem: string): ICardImageStemParts | null {
    const match = cardImageStemPattern.exec(stem);
    if (!match || Number(match[1]) < 1) {
        return null;
    }

    const cardNumber = Number(match[1]);
    const face = match[2] === '-base2' ? CardImageFace.SecondBase : match[2] === '-base' ? CardImageFace.Base : CardImageFace.Primary;
    return cardImageStem(cardNumber, face) === stem ? { cardNumber, face } : null;
}

/** The folder holding one format and size of a set's images in one locale, ending in `/`, for listing. */
export function cardImageFolder(setCode: string, locale: CardImageLocale, format: CardImageFormat, size: CardImageSize): string {
    assertSetCode(setCode);
    return `${cardImagesRoot}/${setCode}/${locale}/${format}/${size}/`;
}

export function cardImageKey(location: ICardImageLocation): string {
    const folder = cardImageFolder(location.setCode, location.locale, location.format, location.size);
    return folder + cardImageStem(location.cardNumber, location.face) + imageExtension;
}

/**
 * Where a card's main file lives: its English, standard, large image, which carries the card's labels
 * and is uploaded last. That is the `NNN` image, except for a leader whose faces are both landscape,
 * which has no `NNN` image and uses `NNN-base`.
 */
export function cardMainFileLocation(setCode: string, cardNumber: number): ICardImageLocation {
    return {
        setCode,
        locale: CardImageLocale.English,
        format: CardImageFormat.Standard,
        size: CardImageSize.Large,
        cardNumber,
        face: isLandscapeDoubleLeader(setCode, cardNumber) ? CardImageFace.Base : CardImageFace.Primary,
    };
}

export function cardMainFileKey(setCode: string, cardNumber: number): string {
    return cardImageKey(cardMainFileLocation(setCode, cardNumber));
}

/** The S3 key of a token image. Tokens are keyed by their numeric FFG id and have no size split. */
export function tokenImageKey(tokenId: string, locale: CardImageLocale, format: CardImageFormat): string {
    Contract.assertTrue(tokenIdPattern.test(tokenId), `Token id must be numeric, got '${tokenId}'`);
    return `${cardImagesRoot}/${tokenFolder}/${locale}/${format}/${tokenId}${imageExtension}`;
}

/**
 * Where a token's main file lives: its English standard image. Like a card's main file, it carries
 * the token's labels, including its pin, and is uploaded last.
 */
export function tokenMainFileKey(tokenId: string): string {
    return tokenImageKey(tokenId, CardImageLocale.English, CardImageFormat.Standard);
}

/** The S3 key of a set's card-status index. */
export function cardStatusIndexKey(setCode: string): string {
    assertSetCode(setCode);
    return `${cardImagesRoot}/${setCode}/${indexFileName}`;
}

/**
 * Reads a card image key back into its parts, or returns `null` for any key that isn't one: a token
 * image, an index, an unknown locale, format or size, or a stem that isn't written exactly as
 * {@link cardImageStem} writes it (such as `22` or `0022` for card 22).
 */
export function parseCardImageKey(key: string): ICardImageLocation | null {
    const match = cardImageKeyPattern.exec(key);
    if (!match) {
        return null;
    }

    const [, setCode, locale, format, size, stem] = match;
    const stemParts = parseCardImageStem(stem);
    if (
        !EnumHelpers.isEnumValue(locale, CardImageLocale) ||
        !EnumHelpers.isEnumValue(format, CardImageFormat) ||
        !EnumHelpers.isEnumValue(size, CardImageSize) ||
        !stemParts
    ) {
        return null;
    }

    const location: ICardImageLocation = {
        setCode,
        locale: locale as CardImageLocale,
        format: format as CardImageFormat,
        size: size as CardImageSize,
        ...stemParts,
    };

    return cardImageKey(location) === key ? location : null;
}

function assertSetCode(setCode: string): void {
    Contract.assertTrue(isCardImageSetCode(setCode), `Set code must be upper-case letters and digits, got '${setCode}'`);
}

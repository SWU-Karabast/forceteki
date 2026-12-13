import type { IImageSettings } from '../CardImagesOptions';
import { unsharpMask } from './PillowUnsharpMask';
import type { IRgbImage } from './RgbImage';
import { decodeToRgbAsync, encodeWebpAsync, resizeLanczosAsync } from './RgbImage';
import { scaleToMax } from './ScaleToMax';

/**
 * The processed images the site shows, made as the Python pipeline makes them:
 *
 * - **Standard** images are resized from the source image to a longest side of 400 px (large) and
 *   200 px (small), sharpened with Pillow's unsharp mask, and saved as WebP at quality 90.
 * - **Truncated** images, shown for cards in play, are made from the saved standard large WebP: its
 *   top 255 and bottom 32 rows are joined and resized to 180 px (large) and 100 px (small), without
 *   sharpening. Landscape images and images too short to crop have none.
 * - **Tokens** get a standard image at 400 px and a truncated one at 180 px.
 *
 * The truncated images start from the encoded WebP, not the pixels before encoding, because the
 * Python pipeline reads that file back from disk.
 */

/**
 * The version of these settings, recorded in every image's labels. Raise it with any deliberate
 * change to how images are made, so the files made the old way can be found.
 */
export const cardImageProcessingVersion = 1;

/** Why an image has no truncated version. */
export enum TruncateSkipReason {
    Landscape = 'landscape',

    /** Shorter than the rows a truncated image keeps. */
    TooShort = 'tooShort',
}

/** The truncated images in the order of the sizes asked for, or why there are none. */
export type TruncatedImagesResult =
  | { images: Buffer[]; skipped?: never }
  | { images?: never; skipped: TruncateSkipReason };

/** A card's standard sizes: large, then small. */
export function cardStandardDimensions(settings: IImageSettings): number[] {
    return [settings.largeDimension, settings.smallDimension];
}

/** A card's truncated sizes: large, then small. */
export function cardTruncatedDimensions(settings: IImageSettings): number[] {
    return [settings.truncatedLargeDimension, settings.truncatedSmallDimension];
}

/** A token's standard size; tokens have no small images. */
export function tokenStandardDimensions(settings: IImageSettings): number[] {
    return [settings.largeDimension];
}

/** A token's truncated size. */
export function tokenTruncatedDimensions(settings: IImageSettings): number[] {
    return [settings.truncatedLargeDimension];
}

/**
 * Standard images of a source image, one per longest-side size, each resized from the source
 * (not from one another) and sharpened.
 */
export async function makeStandardImagesAsync(source: Uint8Array, maxDimensions: readonly number[], settings: IImageSettings): Promise<Buffer[]> {
    const image = await decodeToRgbAsync(source);
    const results: Buffer[] = [];
    for (const maxDimension of maxDimensions) {
        const size = scaleToMax(image.width, image.height, maxDimension);
        const resized = await resizeLanczosAsync(image, size.width, size.height);
        results.push(await encodeWebpAsync(unsharpMask(resized), settings.webpQuality));
    }

    return results;
}

/** Truncated images made from a standard large WebP, one per longest-side size. */
export async function makeTruncatedImagesAsync(standardLarge: Uint8Array, maxDimensions: readonly number[], settings: IImageSettings): Promise<TruncatedImagesResult> {
    const image = await decodeToRgbAsync(standardLarge);
    if (image.width > image.height) {
        return { skipped: TruncateSkipReason.Landscape };
    }
    if (image.height < settings.topCrop + settings.bottomCrop) {
        return { skipped: TruncateSkipReason.TooShort };
    }

    const joined = joinTopAndBottom(image, settings.topCrop, settings.bottomCrop);
    const images: Buffer[] = [];
    for (const maxDimension of maxDimensions) {
        const size = scaleToMax(joined.width, joined.height, maxDimension);
        images.push(await encodeWebpAsync(await resizeLanczosAsync(joined, size.width, size.height), settings.webpQuality));
    }

    return { images };
}

/** The image's top `topRows` rows with its bottom `bottomRows` rows directly below them. */
function joinTopAndBottom(image: IRgbImage, topRows: number, bottomRows: number): IRgbImage {
    const rowBytes = image.width * 3;
    const data = Buffer.alloc((topRows + bottomRows) * rowBytes);
    image.data.copy(data, 0, 0, topRows * rowBytes);
    image.data.copy(data, topRows * rowBytes, (image.height - bottomRows) * rowBytes, image.height * rowBytes);
    return { width: image.width, height: topRows + bottomRows, data };
}

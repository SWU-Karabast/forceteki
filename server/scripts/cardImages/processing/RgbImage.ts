import type { Sharp } from 'sharp';
import sharp from 'sharp';

/** Raw 8-bit RGB pixels, three bytes per pixel, row by row. */
export interface IRgbImage {
    width: number;
    height: number;
    data: Buffer;
}

const rgbChannels = 3;

/** An image that couldn't be decoded, such as a truncated download or an HTML page saved as `.png`. */
export class ImageDecodeError extends Error {
    public constructor(detail: string) {
        super(`The image couldn't be decoded: ${detail}`);
        this.name = 'ImageDecodeError';
    }
}

/**
 * Decodes an image to RGB the way the Python pipeline's loader (`cv2.imread(..., IMREAD_UNCHANGED)`
 * then `COLOR_BGR2RGB`) does, which was checked against it with OpenCV 5.1:
 * - transparency is dropped, not blended: a transparent pixel keeps the colour stored under it;
 * - an embedded ICC profile and EXIF orientation are ignored;
 * - greyscale becomes equal RGB, and 16-bit images become 8-bit.
 */
export async function decodeToRgbAsync(bytes: Uint8Array): Promise<IRgbImage> {
    try {
        const { data, info } = await sharp(bytes, { ignoreIcc: true })
            .removeAlpha()
            .toColourspace('srgb')
            .raw({ depth: 'uchar' })
            .toBuffer({ resolveWithObject: true });

        if (info.channels !== rgbChannels) {
            throw new Error(`expected ${rgbChannels} channels, got ${info.channels}`);
        }

        return { width: info.width, height: info.height, data };
    } catch (error) {
        throw new ImageDecodeError((error as Error).message);
    }
}

/** An image's size, read from its header without decoding the pixels. */
export async function readImageSizeAsync(bytes: Uint8Array): Promise<{ width: number; height: number }> {
    try {
        const { width, height } = await sharp(bytes).metadata();
        return { width, height };
    } catch (error) {
        throw new ImageDecodeError((error as Error).message);
    }
}

/** Resizes to exactly the given size with a Lanczos (a = 3) filter, the kind the Python pipeline uses. */
export async function resizeLanczosAsync(image: IRgbImage, width: number, height: number): Promise<IRgbImage> {
    const { data, info } = await rawInput(image)
        .resize(width, height, { kernel: 'lanczos3', fit: 'fill' })
        .raw()
        .toBuffer({ resolveWithObject: true });

    return { width: info.width, height: info.height, data };
}

/** Encodes as lossy WebP with the settings Pillow uses by default (method 4, which sharp calls effort). */
export function encodeWebpAsync(image: IRgbImage, quality: number): Promise<Buffer> {
    return rawInput(image)
        .webp({ quality, effort: 4 })
        .toBuffer();
}

function rawInput(image: IRgbImage): Sharp {
    return sharp(image.data, { raw: { width: image.width, height: image.height, channels: rgbChannels } });
}

import type { IRgbImage } from './RgbImage';

/**
 * Pillow's `ImageFilter.UnsharpMask`, ported line for line from Pillow 13.0.0's
 * `src/libImaging/UnsharpMask.c` and `src/libImaging/BoxBlur.c`, so the TypeScript pipeline sharpens
 * pixels exactly as the Python one does. The specs check it against Pillow's own output byte for byte.
 * (libvips' sharpen is a different operation, and would make every image differ.)
 *
 * Pillow approximates the Gaussian blur with three passes of a box blur with a fractional radius,
 * in 8.24 fixed point. The C code computes the radius in single precision, which
 * {@link Math.fround} reproduces here.
 */

export interface IUnsharpMaskSettings {

    /** The blur radius (Pillow's Gaussian standard deviation). */
    radius: number;

    /** How strongly to sharpen, as a percentage of the difference from the blurred image. */
    percent: number;

    /** Only differences greater than this are sharpened. */
    threshold: number;
}

/** The Python pipeline's settings: `UnsharpMask(radius=1, percent=50, threshold=10)`. */
export const pipelineUnsharpMaskSettings: Readonly<IUnsharpMaskSettings> = { radius: 1, percent: 50, threshold: 10 };

/** Pillow's `ImagingGaussianBlur` always uses three box-blur passes. */
const gaussianBoxBlurPasses = 3;
const channels = 3;
const fixedPointOne = 1 << 24;
const fixedPointHalf = 1 << 23;

/** `ImagingUnsharpMask`: sharpens each channel of each pixel whose difference from the blurred image exceeds the threshold. */
export function unsharpMask(image: IRgbImage, settings: IUnsharpMaskSettings = pipelineUnsharpMaskSettings): IRgbImage {
    const blurred = gaussianBlur(image, settings.radius);
    const output = Buffer.alloc(image.data.length);
    for (let i = 0; i < image.data.length; i++) {
        const original = image.data[i];
        const diff = original - blurred[i];
        // C integer division truncates toward zero.
        output[i] = Math.abs(diff) > settings.threshold ? clip8(original + Math.trunc((diff * settings.percent) / 100)) : original;
    }

    return { width: image.width, height: image.height, data: output };
}

/** `ImagingGaussianBlur` with the same radius in both directions, as `ImagingUnsharpMask` calls it. */
function gaussianBlur(image: IRgbImage, radius: number): Uint8Array {
    const boxRadius = gaussianBoxBlurRadius(radius, gaussianBoxBlurPasses);
    return boxBlur(image, boxRadius, gaussianBoxBlurPasses);
}

/**
 * `_gaussian_blur_radius`: the fractional box radius whose repeated box blur approximates a Gaussian
 * (Gwosdek et al., "Theoretical foundations of Gaussian convolution by extended box filtering").
 * The variables are C `float`s, so every float operation is rounded to single precision; the
 * `sqrt` and `floor` lines are computed in double precision, as in C, before being stored.
 */
export function gaussianBoxBlurRadius(radius: number, passes: number): number {
    const f = Math.fround;
    const r = f(radius);
    const sigma2 = f(f(r * r) / passes);
    const boxLength = f(Math.sqrt(12.0 * sigma2 + 1.0));
    const l = f(Math.floor((boxLength - 1.0) / 2.0));
    let a = f(f(f(2 * l) + 1) * f(f(l * f(l + 1)) - f(3 * sigma2)));
    a = f(a / f(6 * f(sigma2 - f(f(l + 1) * f(l + 1)))));
    return f(l + a);
}

/** `ImagingBoxBlur` with equal radii: `passes` horizontal passes, then `passes` vertical ones. */
function boxBlur(image: IRgbImage, radius: number, passes: number): Uint8Array {
    if (radius === 0) {
        return Uint8Array.from(image.data);
    }

    let data: Uint8Array = image.data;
    const rowStride = image.width * channels;
    for (let pass = 0; pass < passes; pass++) {
        data = blurLines(data, radius, image.height, rowStride, image.width, channels);
    }
    for (let pass = 0; pass < passes; pass++) {
        data = blurLines(data, radius, image.width, channels, image.height, rowStride);
    }

    return data;
}

/**
 * `ImagingHorizontalBoxBlur`, generalized with strides so the vertical passes need no transpose:
 * blurs `lineCount` lines of `lineLength` pixels, where line `i` starts at `i * lineStride` and its
 * pixels are `pixelStride` bytes apart.
 */
function blurLines(input: Uint8Array, floatRadius: number, lineCount: number, lineStride: number, lineLength: number, pixelStride: number): Uint8Array {
    const output = new Uint8Array(input.length);
    const radius = Math.trunc(floatRadius);
    // (UINT32)(1 << 24) / (floatRadius * 2 + 1): a float division, truncated to an integer.
    const ww = Math.trunc(Math.fround(fixedPointOne / Math.fround(Math.fround(floatRadius * 2) + 1)));
    const fw = Math.floor(((fixedPointOne - (radius * 2 + 1) * ww) >>> 0) / 2);
    const edgeA = Math.min(radius + 1, lineLength);
    const edgeB = Math.max(lineLength - radius - 1, 0);

    for (let line = 0; line < lineCount; line++) {
        for (let channel = 0; channel < channels; channel++) {
            blurLine(input, output, line * lineStride + channel, pixelStride, lineLength - 1, radius, edgeA, edgeB, ww, fw);
        }
    }

    return output;
}

/** `ImagingLineBoxBlur32` for one channel of one line. */
function blurLine(
    input: Uint8Array,
    output: Uint8Array,
    start: number,
    step: number,
    lastx: number,
    radius: number,
    edgeA: number,
    edgeB: number,
    ww: number,
    fw: number
): void {
    const at = (x: number): number => input[start + x * step];
    const save = (x: number, bulk: number): void => {
        output[start + x * step] = (bulk + fixedPointHalf) >>> 24;
    };

    // The accumulator for pixel -1: the first pixel stands in for everything left of the image.
    let acc = at(0) * (radius + 1);
    for (let x = 0; x < edgeA - 1; x++) {
        acc += at(x);
    }
    acc += at(lastx) * (radius - edgeA + 1);

    if (edgeA <= edgeB) {
        for (let x = 0; x < edgeA; x++) {
            acc += at(x + radius) - at(0);
            save(x, acc * ww + (at(0) + at(x + radius + 1)) * fw);
        }
        for (let x = edgeA; x < edgeB; x++) {
            acc += at(x + radius) - at(x - radius - 1);
            save(x, acc * ww + (at(x - radius - 1) + at(x + radius + 1)) * fw);
        }
        for (let x = edgeB; x <= lastx; x++) {
            acc += at(lastx) - at(x - radius - 1);
            save(x, acc * ww + (at(x - radius - 1) + at(lastx)) * fw);
        }
    } else {
        for (let x = 0; x < edgeB; x++) {
            acc += at(x + radius) - at(0);
            save(x, acc * ww + (at(0) + at(x + radius + 1)) * fw);
        }
        for (let x = edgeB; x < edgeA; x++) {
            acc += at(lastx) - at(0);
            save(x, acc * ww + (at(0) + at(lastx)) * fw);
        }
        for (let x = edgeA; x <= lastx; x++) {
            acc += at(lastx) - at(x - radius - 1);
            save(x, acc * ww + (at(x - radius - 1) + at(lastx)) * fw);
        }
    }
}

function clip8(value: number): number {
    return value >= 255 ? 255 : value <= 0 ? 0 : value;
}

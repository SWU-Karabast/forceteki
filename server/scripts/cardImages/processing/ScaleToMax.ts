/**
 * The size an image is scaled to so its longest side is `maxDimension`, computed exactly as the
 * Python pipeline does (`int(w * (max_dim / max(w, h)))`): the same floating-point operations in the
 * same order, truncated. That sometimes gives a long side one pixel short, such as 399 for a
 * 116 × 161 image scaled to 400, and must, or every such file would count as changed.
 */
export function scaleToMax(width: number, height: number, maxDimension: number): { width: number; height: number } {
    const scale = maxDimension / Math.max(width, height);
    const scaled = { width: Math.trunc(width * scale), height: Math.trunc(height * scale) };
    if (scaled.width < 1 || scaled.height < 1) {
        throw new Error(`A ${width} × ${height} image can't be scaled to a longest side of ${maxDimension}: one side would be empty`);
    }

    return scaled;
}

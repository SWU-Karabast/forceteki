/**
 * Deterministic RGB pixels for the image processing specs: `((x * 37 + y * 91 + c * 53) * k + x * y * 7) % 256`
 * for channel `c` of the pixel at (`x`, `y`), row by row. The script that made `fixtures/pillowReference.json`
 * built its Pillow images with the same formula, so the specs can rebuild the exact input.
 */
export function testPattern(width: number, height: number, k: number): Buffer {
    const data = Buffer.alloc(width * height * 3);
    let index = 0;
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            for (let c = 0; c < 3; c++) {
                data[index++] = ((x * 37 + y * 91 + c * 53) * k + x * y * 7) % 256;
            }
        }
    }

    return data;
}

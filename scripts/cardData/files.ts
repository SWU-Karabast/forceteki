// Listing the files of a folder of card-data/, for loading it (sources.ts) and for writing card-data/official
// (officialFolder.ts).

import fs from 'fs';
import path from 'path';

/** Every file under `folder` (none if it does not exist), by path relative to it with forward slashes, sorted. */
export function listFiles(folder: string): string[] {
    if (!fs.existsSync(folder)) {
        return [];
    }
    return fs.readdirSync(folder, { recursive: true, encoding: 'utf8' })
        .filter((entry) => fs.statSync(path.join(folder, entry)).isFile())
        .map((entry) => entry.split(path.sep).join('/'))
        .sort();
}

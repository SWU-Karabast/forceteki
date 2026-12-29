// Listing the files of a folder of card-data/, for loading it (sources.ts) and for writing card-data/official
// (officialFolder.ts).

import fs from 'fs';
import path from 'path';
import { isHiddenPath } from '../cardDataHash';

/**
 * Every file under `folder` (none if it does not exist) but hidden ones, such as the .DS_Store macOS adds (see
 * isHiddenPath), by path relative to it with forward slashes, sorted.
 */
export function listFiles(folder: string): string[] {
    if (!fs.existsSync(folder)) {
        return [];
    }
    return fs.readdirSync(folder, { recursive: true, encoding: 'utf8' })
        .filter((entry) => !isHiddenPath(entry) && fs.statSync(path.join(folder, entry)).isFile())
        .map((entry) => entry.split(path.sep).join('/'))
        .sort();
}

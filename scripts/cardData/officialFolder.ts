// Writing card-data/official: `fetch-cards` works out every file to write and remove first (planOfficialFiles), so a
// problem stops it before anything changes, then makes the changes (applyOfficialFiles).

import fs from 'fs';
import path from 'path';
import { normalizeLineEndings } from '../cardDataHash';
import type { ICardDataSources } from './generate';
import { listFiles } from './files';
import { officialCardPath, renderOfficialCard, renderSets, renderTraitNames, setsFileName, traitNamesFileName } from './officialFiles';

export interface IOfficialFilesPlan {

    /** The files to write, by path relative to card-data/official, with their contents: only those that change. */
    write: Map<string, string>;

    /** The files to remove, by path relative to card-data/official. */
    remove: string[];
}

/**
 * What writing `sources` to `folder` (card-data/official) changes: the files whose content changes, and the files no
 * record has any more. Throws, before anything is written, if two records would go in the same file.
 */
export function planOfficialFiles(folder: string, sources: Pick<ICardDataSources, 'officialCards' | 'sets' | 'traitNames'>): IOfficialFilesPlan {
    const wanted = new Map<string, string>();
    const recordsByPath = new Map<string, string[]>();
    for (const { value } of sources.officialCards) {
        const file = officialCardPath(value);
        recordsByPath.set(file, [...(recordsByPath.get(file) ?? []), value.id]);
        wanted.set(file, renderOfficialCard(value));
    }

    const collisions = [...recordsByPath].filter(([, ids]) => ids.length > 1);
    if (collisions.length > 0) {
        throw new Error(
            'Several card records would be written to the same file, so one would be lost. Nothing has been written:\n  ' +
            collisions.map(([file, ids]) => `card-data/official/${file}: ${ids.join(', ')}`).join('\n  ')
        );
    }
    wanted.set(setsFileName, renderSets(sources.sets));
    wanted.set(traitNamesFileName, renderTraitNames(sources.traitNames));

    const existing = new Set(listFiles(folder));
    const write = new Map([...wanted].filter(([file, content]) => !existing.has(file) ||
      normalizeLineEndings(fs.readFileSync(path.join(folder, file), 'utf8')) !== content));
    const remove = [...existing].filter((file) => !wanted.has(file));

    return { write, remove };
}

/** Makes the changes of a plan to `folder`, and removes any folder left empty (a set whose last record has gone). */
export function applyOfficialFiles(folder: string, plan: IOfficialFilesPlan) {
    for (const file of plan.remove) {
        fs.rmSync(path.join(folder, file));
    }
    for (const [file, content] of plan.write) {
        const filePath = path.join(folder, file);
        fs.mkdirSync(path.dirname(filePath), { recursive: true });
        fs.writeFileSync(filePath, content);
    }

    if (fs.existsSync(folder)) {
        for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
            const subfolder = path.join(folder, entry.name);
            if (entry.isDirectory() && fs.readdirSync(subfolder).length === 0) {
                fs.rmdirSync(subfolder);
            }
        }
    }
}

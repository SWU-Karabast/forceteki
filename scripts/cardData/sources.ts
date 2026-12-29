// Loads card-data/: the official records, the sets, the mocks and the mock reprints. The files are TypeScript, so this
// runs under ts-node (see `generate-cards` and `fetch-cards` in package.json). Every problem found is reported
// together, each with its file.

import fs from 'fs';
import path from 'path';
import type { IMockCard, IMockReprint, IOfficialCard, SetCode } from '../../card-data/defineCard';
import { compareSetCodes, formatSetCode } from './cardRecord';
import { ChecksumStatus, checkChecksum } from './checksum';
import { listFiles } from './files';
import type { ICardDataPatches, ICardDataSources, ISourceFile } from './generate';
import { checkMock, checkMockReprints, mockInternalName, mockReprintsFileName } from './mocks';
import { checkOfficialCard, checkSets, setsFileName } from './officialFiles';

export const cardDataRoot = path.join(__dirname, '../../card-data');

/** Loads a file of card-data/ and returns its exports. */
export type ModuleLoader = (absolutePath: string) => Record<string, unknown>;

/** Loads a file with `require`, afresh: `fetch-cards` reads card-data/official again after writing it. */
export const requireFresh: ModuleLoader = (absolutePath) => {
    // require.cache is Node's, and deleting a module's entry is how it is loaded again
    // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
    delete require.cache[require.resolve(absolutePath)];
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require(absolutePath);
};

/** The file's default export, or undefined (with the problem added) if it cannot be loaded or has none. */
function loadDefault(loadModule: ModuleLoader, file: string, where: string, problems: string[]): unknown {
    let exports: Record<string, unknown>;
    try {
        exports = loadModule(file);
    } catch (error) {
        problems.push(`${where} cannot be loaded: ${error instanceof Error ? error.message : String(error)}`);
        return undefined;
    }

    if (exports?.default === undefined) {
        problems.push(`${where} has no default export: its card goes in \`export default define...({ ... })\``);
        return undefined;
    }
    return exports.default;
}

/** The files of `folder`, adding a problem for each that is not a .ts file: nothing else would be read. */
function listTypeScriptFiles(folder: string, folderName: string, problems: string[]): string[] {
    const files = listFiles(folder);
    for (const file of files.filter((file) => !file.endsWith('.ts'))) {
        problems.push(`card-data/${folderName}/${file} is not a .ts file: only .ts files in card-data/${folderName} are read, so remove it or give it the right name`);
    }
    return files.filter((file) => file.endsWith('.ts'));
}

function loadOfficial(root: string, loadModule: ModuleLoader, problems: string[]) {
    const folder = path.join(root, 'official');
    const officialCards: ISourceFile<IOfficialCard>[] = [];
    let sets: SetCode[] | null = null;

    for (const file of listTypeScriptFiles(folder, 'official', problems)) {
        const where = `card-data/official/${file}`;
        const absolutePath = path.join(folder, file);

        const status = checkChecksum(fs.readFileSync(absolutePath, 'utf8'));
        if (status === ChecksumStatus.Missing) {
            problems.push(`${where} has no checksum line: only \`npm run fetch-cards\` adds files to card-data/official (a card FFG has not published goes in card-data/mocks)`);
            continue;
        }
        if (status === ChecksumStatus.Mismatch) {
            problems.push(`${where} has been edited by hand: restore it (\`git checkout -- ${where}\`), and correct the card in card-data/patches instead`);
            continue;
        }

        const value = loadDefault(loadModule, absolutePath, where, problems);
        if (value === undefined) {
            continue;
        }
        if (file === setsFileName) {
            problems.push(...checkSets(value).map((problem) => `${where} ${problem}`));
            sets = value as SetCode[];
        } else if (file.split('/').length !== 2) {
            problems.push(`${where} is not in a set's folder (card-data/official/<SET>/)`);
        } else {
            problems.push(...checkOfficialCard(value, file).map((problem) => `${where} ${problem}`));
            officialCards.push({ path: where, value: value as IOfficialCard });
        }
    }

    // without any official file (before the first `fetch-cards`), there are no sets either
    if (sets == null && officialCards.length > 0) {
        problems.push(`card-data/official/${setsFileName} is missing`);
    }

    // sets.ts lists every set the records have printings in, as `fetch-cards` writes it from them
    if (sets != null) {
        const setCodes = new Set<string>(sets);
        for (const { path: file, value } of officialCards) {
            for (const printing of (value.printings ?? []).filter((printing) => !setCodes.has(printing.set))) {
                problems.push(`${file} has the printing ${formatSetCode(printing)}, in a set card-data/official/${setsFileName} does not list`);
            }
        }
    }

    const filesById = new Map<string, string[]>();
    for (const { path: file, value } of officialCards) {
        filesById.set(value.id, [...(filesById.get(value.id) ?? []), file]);
    }
    for (const [id, files] of filesById) {
        if (files.length > 1) {
            problems.push(`${files.join(' and ')} have the same id ${id}`);
        }
    }

    return { officialCards, sets: sets ?? [] };
}

function loadMocks(root: string, loadModule: ModuleLoader, problems: string[]) {
    const folder = path.join(root, 'mocks');
    const mocks: ISourceFile<IMockCard>[] = [];
    const filesByName = new Map<string, string[]>();
    let mockReprints: IMockReprint[] | null = null;

    for (const file of listTypeScriptFiles(folder, 'mocks', problems)) {
        const where = `card-data/mocks/${file}`;
        const value = loadDefault(loadModule, path.join(folder, file), where, problems);
        if (value === undefined) {
            continue;
        }
        if (file === mockReprintsFileName) {
            problems.push(...checkMockReprints(value).map((problem) => `${where} ${problem}`));
            mockReprints = value as IMockReprint[];
        } else if (file.split('/').length !== 2) {
            problems.push(`${where} is not in a set's folder (card-data/mocks/<SET>/)`);
        } else {
            const mockProblems = checkMock(value, file);
            problems.push(...mockProblems.map((problem) => `${where} ${problem}`));
            mocks.push({ path: where, value: value as IMockCard });

            // a card has one internal name, so one mock
            if (mockProblems.length === 0) {
                const name = mockInternalName(value as IMockCard);
                filesByName.set(name, [...(filesByName.get(name) ?? []), where]);
            }
        }
    }

    if (mockReprints == null) {
        problems.push(`card-data/mocks/${mockReprintsFileName} is missing`);
    }
    for (const [name, files] of filesByName) {
        if (files.length > 1) {
            problems.push(`${files.join(' and ')} are mocks of the same card, ${name}`);
        }
    }

    if (problems.length > 0) {
        return { mocks, mockReprints: mockReprints ?? [] };
    }

    // in set order, then by number: the order they come first in the card list
    mocks.sort((a, b) => compareSetCodes(a.value.printing, b.value.printing));

    return { mocks, mockReprints: mockReprints ?? [] };
}

/**
 * Loads card-data/patches afresh: `fetch-cards` reads them again after adding patches to them. Other code takes them
 * from generate.ts, which imports them.
 */
export function loadCardDataPatches(root: string = cardDataRoot): ICardDataPatches {
    const folder = path.join(root, 'patches');
    for (const file of listFiles(folder)) {
        // require.cache is Node's, and deleting a module's entry is how it is loaded again
        // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
        delete require.cache[path.join(folder, file)];
    }

    const patches = requireFresh(path.join(folder, 'index.ts')) as unknown as ICardDataPatches;
    const { fieldPatchSources, nameCorrections, tokens, uniqueSymbol, upgradeStats } = patches;
    return { fieldPatchSources, nameCorrections, tokens, uniqueSymbol, upgradeStats };
}

/**
 * Loads card-data/ (or a folder laid out like it). Throws, listing every problem, if a file is missing or wrong.
 * `loadModule` reads a file; the specs give their own, since they run without ts-node.
 */
export function loadCardDataSources(root: string = cardDataRoot, loadModule: ModuleLoader = requireFresh): ICardDataSources {
    const problems: string[] = [];
    const { officialCards, sets } = loadOfficial(root, loadModule, problems);
    const { mocks, mockReprints } = loadMocks(root, loadModule, problems);

    if (problems.length > 0) {
        throw new Error(`card-data/ has ${problems.length === 1 ? 'a problem' : 'problems'}:\n  ${problems.join('\n  ')}`);
    }

    return { officialCards, sets, mocks, mockReprints };
}

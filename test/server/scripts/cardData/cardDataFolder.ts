// For the card data specs: a folder laid out like card-data/, written to a temporary folder, and a loader that reads
// its TypeScript files the way ts-node would (the specs run compiled, without ts-node).

import fs from 'fs';
import os from 'os';
import path from 'path';
import ts from 'typescript';
import vm from 'vm';
import * as defineCardModule from '../../../../card-data/defineCard';
import type { IMockCard, IMockReprint, IOfficialCard, SetCode, TraitNameTranslations } from '../../../../card-data/defineCard';
import { mockCardPath, mockReprintsFileName } from '../../../../scripts/cardData/mocks';
import { officialCardPath, renderOfficialCard, renderSets, renderTraitNames, setsFileName, traitNamesFileName } from '../../../../scripts/cardData/officialFiles';
import type { ModuleLoader } from '../../../../scripts/cardData/sources';

/** Loads a file of a card-data folder: its only import is defineCard, which it gets from the real module. */
export const transpilingLoader: ModuleLoader = (absolutePath) => {
    const { outputText } = ts.transpileModule(fs.readFileSync(absolutePath, 'utf8'), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
    });
    const exports: Record<string, unknown> = {};
    const module = { exports };
    const requireDefineCard = (specifier: string) => {
        if (!specifier.endsWith('/defineCard')) {
            throw new Error(`${absolutePath} imports ${specifier}`);
        }
        return defineCardModule;
    };
    vm.runInThisContext(`(function (exports, require, module) {\n${outputText}\n})`)(module.exports, requireDefineCard, module);
    return module.exports;
};

export interface ICardDataFolderContents {
    officialCards?: IOfficialCard[];
    sets?: SetCode[] | null;

    /** Left out unless given. */
    traitNames?: TraitNameTranslations;
    mocks?: IMockCard[];
    mockReprints?: IMockReprint[] | null;
}

/** A new empty temporary folder. */
export function makeTemporaryFolder(): string {
    return fs.mkdtempSync(path.join(os.tmpdir(), 'card-data-spec-'));
}

/** Writes a file, creating its folder. */
export function writeFile(root: string, file: string, content: string) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), content);
}

/** The text of a mock's file, as a person would write it. */
export function mockFileText(mock: IMockCard): string {
    return `import { defineMock } from '../../defineCard';\n\nexport default defineMock(${JSON.stringify(mock, null, 4)});\n`;
}

/** Writes a folder laid out like card-data/ in a new temporary folder, and returns it. `null` leaves a file out. */
export function writeCardDataFolder({ officialCards = [], sets = [], traitNames, mocks = [], mockReprints = [] }: ICardDataFolderContents): string {
    const root = makeTemporaryFolder();
    for (const card of officialCards) {
        writeFile(root, `official/${officialCardPath(card)}`, renderOfficialCard(card));
    }
    if (sets != null) {
        writeFile(root, `official/${setsFileName}`, renderSets(sets));
    }
    if (traitNames != null) {
        writeFile(root, `official/${traitNamesFileName}`, renderTraitNames(traitNames));
    }
    for (const mock of mocks) {
        writeFile(root, `mocks/${mockCardPath(mock)}`, mockFileText(mock));
    }
    if (mockReprints != null) {
        writeFile(root, `mocks/${mockReprintsFileName}`, `import { defineMockReprints } from '../defineCard';\n\nexport default defineMockReprints(${JSON.stringify(mockReprints)});\n`);
    }
    return root;
}

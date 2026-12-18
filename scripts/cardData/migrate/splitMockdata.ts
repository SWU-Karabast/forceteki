/* eslint no-console:0 */
// One-off: splits scripts/mockdata.js into card-data/mocks, one file per mock card, and mocks/reprints.ts. Each mock's
// card data from its new file is checked against what mockdata.js built for it, byte for byte.
//
// Run with `npx ts-node --transpile-only scripts/cardData/migrate/splitMockdata.ts <mockdata.js>` (after a rebase, from
// `git show origin/main:scripts/mockdata.js`). Removed once the migration is in.

import fs from 'fs';
import path from 'path';
import vm from 'vm';
import type { IMockCard, IMockReprint, SetCode } from '../../../card-data/defineCard';
import { buildMockCard, mockCardPath, mockReprintsFileName } from '../mocks';
import { literal, quote } from '../officialFiles';

const projectRoot = path.join(__dirname, '../../..');
const mocksFolder = path.join(projectRoot, 'card-data/mocks');

/** A mock as mockdata.js has it: buildMockCard's argument. */
type OldMockInput = Omit<IMockCard, 'type' | 'printing'> & {
    types: string[];
    setId: { set: string; number: number };
    internalName: string;
};

/** Runs mockdata.js, capturing what each buildMockCard call is given and what it returns, and the mock reprints. */
function readMockdata(mockdataPath: string) {
    const source = fs.readFileSync(mockdataPath, 'utf8')
        .replace('function buildMockCard(cardData) {', 'function buildMockCard(cardData) {\n    return captureMock(cardData, buildMockCardOriginal(cardData));\n}\nfunction buildMockCardOriginal(cardData) {');

    const captured: { input: OldMockInput; output: unknown }[] = [];
    const moduleExports: Record<string, unknown> = {};
    const sandbox = {
        module: { exports: moduleExports },
        console,
        captureMock: (input: OldMockInput, output: unknown) => {
            captured.push({ input: structuredClone(input), output: structuredClone(output) });
            return output;
        },
    };
    vm.runInNewContext(`${source}\nmodule.exports.mockReprints = mockReprints;`, sandbox, { filename: mockdataPath });

    return { captured, mockReprints: sandbox.module.exports.mockReprints as { internalName: string; setId: { set: string; number: number } }[] };
}

/** The fields of a mock, in the order they are written. */
const fieldOrder: (keyof IMockCard)[] = [
    'title', 'subtitle', 'type', 'unique', 'cost', 'power', 'hp', 'arena', 'aspects', 'traits', 'keywords', 'text',
    'deployBox', 'epicAction', 'hasNonKeywordAbility', 'upgradePower', 'upgradeHp', 'backSideTitle', 'backSideSubtitle',
    'backSideAspects', 'backSideTraits', 'printing',
];

function toMock(input: OldMockInput): IMockCard {
    if (input.types.length !== 1) {
        throw new Error(`${input.internalName} has the types ${input.types.join(', ')}: a mock has one`);
    }

    const mock: Partial<IMockCard> = {};
    for (const field of fieldOrder) {
        const value = field === 'type' ? input.types[0] : field === 'printing' ? { ...input.setId } : input[field as keyof OldMockInput];
        const isEmpty = value == null || value === '' || (Array.isArray(value) && value.length === 0);
        if (!isEmpty) {
            (mock as Record<string, unknown>)[field] = value;
        }
    }

    // hasNonKeywordAbility only matters for a card without the text it would fill
    const withoutFlag: IMockCard = { ...mock as IMockCard };
    delete withoutFlag.hasNonKeywordAbility;
    if (JSON.stringify(buildMockCard(withoutFlag)) === JSON.stringify(buildMockCard(mock as IMockCard))) {
        return withoutFlag;
    }
    return mock as IMockCard;
}

function renderMock(mock: IMockCard): string {
    const lines = ['import { defineMock } from \'../../defineCard\';', '', 'export default defineMock({'];
    for (const field of fieldOrder) {
        const value = mock[field];
        if (value === undefined) {
            continue;
        }
        lines.push(field === 'printing'
            ? `    printing: { set: ${quote(mock.printing.set)}, number: ${mock.printing.number} },`
            : `    ${field}: ${literal(value)},`);
    }
    lines.push('});', '');
    return lines.join('\n');
}

function renderReprints(reprints: IMockReprint[]): string {
    return [
        '// Upcoming printings of cards FFG has already published. Each adds its printing to the official card\'s, so the',
        '// card keeps its data and its implementation. A set FFG does not have yet counts as the newest, so the printing',
        '// becomes the card\'s setId. A card FFG has not published at all is a mock card instead (card-data/mocks/<SET>/).',
        '//',
        '// An entry: { internalName: \'luke-skywalker#faithful-friend\', printing: { set: \'SKY\', number: 300 } }',
        '',
        'import { defineMockReprints } from \'../defineCard\';',
        '',
        'export default defineMockReprints([',
        ...reprints.map((reprint) => `    { internalName: ${quote(reprint.internalName)}, printing: { set: ${quote(reprint.printing.set)}, number: ${reprint.printing.number} } },`),
        ']);',
        '',
    ].join('\n');
}

function main() {
    const mockdataPath = process.argv[2];
    if (mockdataPath == null) {
        throw new Error('Give the path of mockdata.js');
    }

    const { captured, mockReprints } = readMockdata(mockdataPath);
    fs.rmSync(mocksFolder, { recursive: true, force: true });
    const mismatches: string[] = [];

    for (const { input, output } of captured) {
        const mock = toMock(input);
        const built = buildMockCard(mock);
        if (JSON.stringify(built) !== JSON.stringify(output)) {
            mismatches.push(`${input.internalName}:\n    was ${JSON.stringify(output)}\n    now ${JSON.stringify(built)}`);
            continue;
        }

        const filePath = path.join(mocksFolder, mockCardPath(mock));
        fs.mkdirSync(path.dirname(filePath), { recursive: true });
        fs.writeFileSync(filePath, renderMock(mock));
    }

    const reprints = mockReprints.map((reprint): IMockReprint => ({ internalName: reprint.internalName, printing: { set: reprint.setId.set as SetCode, number: reprint.setId.number } }));
    fs.writeFileSync(path.join(mocksFolder, mockReprintsFileName), renderReprints(reprints));

    if (mismatches.length > 0) {
        throw new Error(`These mocks would change:\n  ${mismatches.join('\n  ')}`);
    }
    console.log(`${captured.length} mocks and ${reprints.length} mock reprints written to card-data/mocks`);
}

main();

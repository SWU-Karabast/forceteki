/* eslint no-console:0 */
// One-off: writes card-data/official from the last card data known to be good: the test/json that `get-cards` built
// from the old card API on 12 December 2026, before the API changed. Each card is written as one record with every
// one of its printings, and its values as that data has them, corrections included: the first `fetch-cards` replaces
// them with FFG's, and its report shows what changes. Mocks and tokens are left out (card-data/mocks, patches/tokens.ts).
// Lists are put in alphabetical order, as `fetch-cards` writes them.
//
// Run with `npx ts-node --transpile-only scripts/cardData/migrate/bootstrapOfficial.ts <folder of the old test/json>`,
// adding `--replace` to write card-data/official again when it already has files. Removed once the migration is in.

import fs from 'fs';
import path from 'path';
import type { AspectName, CardTypeName, IOfficialCard, KeywordNameText, SetCode, TraitName } from '../../../card-data/defineCard';
import { nameCorrections } from '../../../card-data/patches';
import { buildInternalName, compareSetCodes, compareSetsByRelease } from '../cardRecord';
import type { CardDataFile } from '../cardDataFile';
import { officialCardPath, renderOfficialCard, renderSets, setsFileName } from '../officialFiles';

const officialFolder = path.join(__dirname, '../../../card-data/official');

/**
 * The old data has the corrected titles, and a record has FFG's: these are FFG's spellings (16 December 2026), by the
 * internal name patches/nameCorrections.ts keys them by.
 */
const officialTitles: Record<string, string> = {
    'zeb-orellios#spectre-four': 'Zeb Orellios',
    'c3p0#die-jedi-dogs': 'C-3P0',
};

function toRecord(card: CardDataFile): IOfficialCard {
    if (card.types.length !== 1) {
        throw new Error(`${card.internalName} has the types ${card.types.join(', ')}`);
    }

    // the official title whose corrected spelling the card has
    const officialTitle = Object.entries(officialTitles)
        .find(([officialName, spelling]) => buildInternalName(spelling, card.subtitle) === officialName &&
          buildInternalName(nameCorrections[officialName].title, card.subtitle) === card.internalName)?.[1];
    const title = officialTitle ?? card.title;

    const record: Partial<IOfficialCard> = {};
    record.id = card.id;
    record.title = title;
    if (card.subtitle) {
        record.subtitle = card.subtitle;
    }
    record.type = card.types[0] as CardTypeName;
    if (card.unique) {
        record.unique = true;
    }
    for (const field of ['cost', 'power', 'hp'] as const) {
        if (card[field] != null) {
            record[field] = card[field];
        }
    }
    if (card.arena != null) {
        record.arena = card.arena as IOfficialCard['arena'];
    }
    record.aspects = [...card.aspects].sort() as AspectName[];
    record.traits = [...card.traits].sort() as TraitName[];
    record.keywords = [...card.keywords ?? []].sort() as KeywordNameText[];
    for (const field of ['text', 'deployBox', 'epicAction', 'pilotText'] as const) {
        if (card[field]) {
            record[field] = card[field];
        }
    }
    record.printings = (card.setCodes ?? []).map(({ set, number }) => ({ set: set as SetCode, number })).sort(compareSetCodes);

    return record as IOfficialCard;
}

function main() {
    const sourceFolder = process.argv.slice(2).find((argument) => !argument.startsWith('--'));
    if (sourceFolder == null) {
        throw new Error('Give the folder of the old test/json');
    }
    if (fs.existsSync(officialFolder) && fs.readdirSync(officialFolder).length > 0 && !process.argv.includes('--replace')) {
        throw new Error('card-data/official already has files: add --replace to write it again from the old data');
    }

    const unknownSpellings = Object.keys(nameCorrections).filter((officialName) => !(officialName in officialTitles));
    if (unknownSpellings.length > 0) {
        throw new Error(`Add FFG's spelling of ${unknownSpellings.join(', ')} to officialTitles`);
    }

    const mockNames = new Set(JSON.parse(fs.readFileSync(path.join(sourceFolder, '_mockCardNames.json'), 'utf8')) as string[]);

    const records: IOfficialCard[] = [];
    for (const file of fs.readdirSync(path.join(sourceFolder, 'Card')).sort()) {
        const card = JSON.parse(fs.readFileSync(path.join(sourceFolder, 'Card', file), 'utf8')) as CardDataFile;
        if (mockNames.has(card.internalName) || card.types.includes('token')) {
            continue;
        }
        records.push(toRecord(card));
    }

    fs.rmSync(officialFolder, { recursive: true, force: true });
    for (const record of records) {
        const filePath = path.join(officialFolder, officialCardPath(record));
        fs.mkdirSync(path.dirname(filePath), { recursive: true });
        fs.writeFileSync(filePath, renderOfficialCard(record));
    }
    // the sets the records have printings in, as `fetch-cards` lists them
    const sets = [...new Set(records.flatMap((record) => record.printings.map((printing) => printing.set)))].sort(compareSetsByRelease);
    fs.writeFileSync(path.join(officialFolder, setsFileName), renderSets(sets));

    console.log(`${records.length} records written to card-data/official (${mockNames.size} mocks and the tokens left out)`);
}

main();

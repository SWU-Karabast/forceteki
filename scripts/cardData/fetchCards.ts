/* eslint no-console:0 */
// `npm run fetch-cards`: downloads FFG's card data into card-data/official, then generates test/json from it. It is
// the only thing that contacts FFG; builds generate the card data from what is committed.
// `npm run fetch-cards -- --from <file>` reads a saved response instead of downloading: every download is saved to
// .cache/fetch-cards/response.json.
// `npm run fetch-cards -- --retire <id>[,<id>...]` removes committed records FFG no longer lists (the report lists
// them), once it is clear FFG has dropped them for good. A set goes once no record to commit has a printing in it.
//
// Steps:
//   1. Download every printing typed Original or Reprint (variants are other art for the same card, and are skipped),
//      keeping those in a set the server knows (SwuSetId), then the card titles and trait names in each other language
//      the cards are printed in. Stop if the response has no printing in a set the committed records have printings in,
//      leaving out the records --retire names.
//   2. Map each card record with its printings and its titles in the other languages (mapCard.ts), and the trait names
//      (card-data/official/traitNames.ts). A record FFG has not given a cardUID yet (a card it is still entering) is
//      left out, and listed. A record that is still mocked (a card in card-data/mocks has its name
//      or one of its printings) is left as it was, and listed: the mock has to go first. A committed record FFG no
//      longer lists is kept, unless FFG lists all of its printings under another record now, or --retire names it.
//      The sets (card-data/official/sets.ts) are those the chosen records have printings in, so a set comes in with
//      its first record.
//   3. Generate the card data from the new records, and from the committed ones, and work out the files to write.
//      Stop if generation fails or two records would share a file: nothing has been written yet.
//   4. Write card-data/official, read it back and generate test/json from what was written, then report every
//      change: what changes in the card data, what changes only in FFG's records (a translated title, or a change a
//      patch or the mapping covers), the trait names, and the patches no longer needed.

import fs from 'fs';
import path from 'path';
import { computeCardDataHash } from '../cardDataHash';
import type { IGeneratedCardData } from './generate';
import { generateCardData, renderCardData, writeCardDataAsync } from './generate';
import {
    asSources, checkCommittedSetsInResponse, chooseRecords, compareCardData, compareRecords, compareSets, compareTraitNames,
    emptyFetchReport, filterKnownSets, findUnchangedRecordFiles, mapRecords, mapTraitNames
} from './fetchRecords';
import type { IOfficialResponse } from './officialApi';
import { fetchOfficialResponseAsync } from './officialApi';
import { applyOfficialFiles, planOfficialFiles } from './officialFolder';
import { cardDataRoot, loadCardDataSources } from './sources';

const projectRoot = path.join(__dirname, '../..');
const officialFolder = path.join(cardDataRoot, 'official');
const outputFolder = path.join(projectRoot, 'test/json');
const responseCachePath = path.join(projectRoot, '.cache/fetch-cards/response.json');

// ############################# The response #############################

async function getResponseAsync(fromFile: string | null): Promise<IOfficialResponse> {
    if (fromFile != null) {
        console.log(`reading FFG's response from ${fromFile}`);
        const saved = JSON.parse(fs.readFileSync(fromFile, 'utf8')) as unknown;
        if (Array.isArray(saved)) {
            throw new Error(`${fromFile} has only the printings, as fetch-cards saved them before it downloaded the names in other languages: download again`);
        }
        return saved as IOfficialResponse;
    }

    const response = await fetchOfficialResponseAsync();

    fs.mkdirSync(path.dirname(responseCachePath), { recursive: true });
    fs.writeFileSync(responseCachePath, JSON.stringify(response));
    console.log(`saved the response to ${path.relative(projectRoot, responseCachePath)} (\`npm run fetch-cards -- --from <file>\` reads it again)`);

    return response;
}

// ############################# Reporting #############################

function printSection(heading: string, lines: string[]) {
    if (lines.length > 0) {
        console.log(`\n${heading}:`);
        for (const line of [...lines].sort()) {
            console.log(`  - ${line}`);
        }
    }
}

/** The value given after `option` on the command line, or null if the option is not there. */
function optionValue(option: string): string | null {
    const index = process.argv.indexOf(option);
    if (index < 0) {
        return null;
    }
    const value = process.argv[index + 1];
    if (value == null || value.startsWith('--')) {
        throw new Error(`${option} needs a value`);
    }
    return value;
}

/** The first file whose content differs between two renderings of the card data, or null if they are the same. */
function firstDifference(a: Map<string, string>, b: Map<string, string>): string | null {
    for (const file of new Set([...a.keys(), ...b.keys()])) {
        if (a.get(file) !== b.get(file)) {
            return file;
        }
    }
    return null;
}

async function mainAsync() {
    const fromFile = optionValue('--from');
    const retire = new Set((optionValue('--retire') ?? '').split(',').filter((id) => id !== '')
        .map((id) => id.trim().padStart(10, '0')));

    const report = emptyFetchReport();

    // first, so a hand-edited file stops the run before anything is downloaded
    const current = loadCardDataSources();

    const response = await getResponseAsync(fromFile);
    const printings = filterKnownSets(response.printings, report);
    checkCommittedSetsInResponse(current, printings, retire);
    const fetched = mapRecords(printings, response.titles, report);
    const traitNames = mapTraitNames(response.traitNames, report);
    console.log(`${response.printings.length} printings (${printings.length} in known sets), ${fetched.length} card records`);

    const next = asSources(chooseRecords(fetched, current, report, retire), traitNames, current);
    const generated = generateCardData(next);

    // what the committed records generate, to compare with (nothing to compare with before the first fetch)
    let previous: IGeneratedCardData | null = null;
    if (current.officialCards.length > 0) {
        try {
            previous = generateCardData(current);
        } catch (error) {
            report.notes.push(`the committed card data does not generate, so nothing is compared with it: ${error instanceof Error ? error.message : error}`);
        }
    }

    const plan = planOfficialFiles(officialFolder, next);
    const unchangedRecordFiles = findUnchangedRecordFiles(plan, current, next);
    applyOfficialFiles(officialFolder, plan);

    // test/json is generated from the files as written, so it is always what a build makes of them
    const written = generateCardData(loadCardDataSources());
    const difference = firstDifference(renderCardData(written), renderCardData(generated));
    if (difference != null) {
        throw new Error(`card-data/official as written does not generate the card data fetch-cards worked out (${difference} differs). This is a bug in fetch-cards: test/json has not been written`);
    }
    await writeCardDataAsync(outputFolder, written, computeCardDataHash());

    console.log(`\ncard-data/official: ${plan.write.size} file(s) written, ${plan.remove.length} removed`);
    console.log(`${written.cards.length} card files written to ${path.relative(projectRoot, outputFolder)} (${written.officialCardCount} official cards, ${written.mockCardNames.length} mocks, and tokens)`);

    if (previous != null) {
        const { changes, changedNames } = compareCardData(previous, written);
        printSection('Changes to the card data', changes);
        printSection('Changes to FFG\'s records that the card files do not show (a translated title, or a change a patch or the mapping covers)', compareRecords(current, next, changedNames));
        if (changes.length === 0) {
            console.log('\nThe card data has not changed.');
        }
    }

    printSection('Changes to the sets (card-data/official/sets.ts)', compareSets(current.sets, next.sets));
    printSection('Changes to the trait names (card-data/official/traitNames.ts)', compareTraitNames(current.traitNames, next.traitNames));
    printSection('Files rewritten although their records have not changed (the way card-data/official is written has changed)', unchangedRecordFiles);
    printSection('Listed by FFG without a cardUID yet, so left out (cards FFG is still entering: fetch again once they have one)', report.incomplete);
    printSection('Published by FFG but still mocked, so left as they were (reconcile each with its mock, then remove the mock)', report.stillMocked);
    printSection('Committed records FFG no longer lists, kept (`--retire <id>` removes one FFG has dropped for good)', report.missing);
    printSection('Committed records FFG no longer lists, removed: FFG lists their printings under another record now', report.replaced);
    printSection('Committed records removed with --retire', report.retired);
    printSection('Patches the official data no longer needs (delete them from card-data/patches)', written.report.obsolete);
    if (written.report.obsolete.length === 0) {
        console.log('\nEvery patch in card-data/patches is still needed.');
    }
    printSection('Names left in English, because their translations would look the same and a player could not tell them apart', written.report.translationClashes);
    printSection('Notes', [...report.notes, ...written.report.notes]);
}

mainAsync().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
});

/* eslint no-console:0 */
// `npm run fetch-cards`: downloads FFG's card data into card-data/official, replaces each mock FFG has published with
// its official card, then generates test/json. It is the only thing that contacts FFG; builds generate the card data
// from what is committed.
// `npm run fetch-cards -- --from <file>` reads a saved response instead of downloading: every download is saved to
// .cache/fetch-cards/response.json.
// `npm run fetch-cards -- --retire <id>[,<id>...]` removes committed records FFG no longer lists (the report lists
// them), once it is clear FFG has dropped them for good. A set goes once no record to commit has a printing in it.
//
// It works in three stages, and changes nothing in the repository before the third, so quitting leaves it as it was.
//   1. Compare. Download every printing typed Original or Reprint (variants are other art for the same card, and are
//      skipped), keeping those in a set the server knows (SwuSetId). Stop if the response has no printing in a set the
//      committed records have printings in, leaving out the records --retire names. Map each card record with its
//      printings (mapCard.ts). A record FFG has not given a cardUID yet (a card it is still entering) is left out, and
//      listed. A committed record FFG no longer lists is kept, unless FFG lists all of its printings under another
//      record now, or --retire names it. The sets (card-data/official/sets.ts) are those the chosen records have
//      printings in, so a set comes in with its first record. A mock FFG has published (a record has its name, or
//      else its printing) is to be replaced by its official card.
//   2. Resolve (reconcile.ts). For each difference that affects play between such a mock and its official card, a
//      person accepts FFG's value or keeps the mock's as a patch. This needs a terminal: without one, the run lists
//      the differences and stops. Then generate the card data, and stop if generation fails or two records would share
//      a file.
//   3. Write card-data/official, the patches kept, and each replaced card's implementation (its id, and its internal
//      name if that changed: implementationIds.ts), and remove the replaced mocks. Read it all back and generate
//      test/json from what was written, then report every change: what changes in the card data, what changes only in
//      FFG's records (a patch or the mapping covers it), the patches no longer needed, and the note for the PR
//      description listing each difference accepted (mockChanges.ts), also saved as .cache/fetch-cards/pr-note.md.

import fs from 'fs';
import path from 'path';
import { computeCardDataHash } from '../cardDataHash';
import { optionValue } from './commandLine';
import type { CardDataFile } from './cardDataFile';
import { findCardOfMock, findTextChanges } from './compareCards';
import type { ICardDataPatches, ICardDataSources, IGeneratedCardData } from './generate';
import { buildCardData, cardDataPatches, checkCardData, generateCardData, officialCardsOf, renderCardData, writeCardDataAsync } from './generate';
import {
    asSources, checkCommittedSetsInResponse, chooseRecords, compareCardData, compareRecords, compareSets, emptyFetchReport,
    filterKnownSets, findLeftoverMocks, findPublishedMocks, findUnchangedRecordFiles, mapRecords
} from './fetchRecords';
import { planImplementationEdits } from './implementationIds';
import { describeMockChanges, renderNote } from './mockChanges';
import { buildMockCard } from './mocks';
import type { IApiPrinting } from './officialApi';
import { fetchPrintingsAsync, PrintingType } from './officialApi';
import { applyOfficialFiles, planOfficialFiles } from './officialFolder';
import { renderPatchAdditions } from './patchWriter';
import type { Ask, IMockToReplace } from './reconcile';
import {
    askChoiceAsync, describeDifferences, emptyPatchAdditions, hasPatchAdditions, needsAnswers, ReconcileStoppedError,
    resolveMockDifferencesAsync, withPatchAdditions
} from './reconcile';
import { cardDataRoot, loadCardDataPatches, loadCardDataSources } from './sources';

const projectRoot = path.join(__dirname, '../..');
const officialFolder = path.join(cardDataRoot, 'official');
const patchesFolder = path.join(cardDataRoot, 'patches');
const outputFolder = path.join(projectRoot, 'test/json');
const responseCachePath = path.join(projectRoot, '.cache/fetch-cards/response.json');
const noteCachePath = path.join(projectRoot, '.cache/fetch-cards/pr-note.md');

// ############################# The response #############################

async function getPrintingsAsync(fromFile: string | null): Promise<IApiPrinting[]> {
    if (fromFile != null) {
        console.log(`reading card printings from ${fromFile}`);
        return JSON.parse(fs.readFileSync(fromFile, 'utf8')) as IApiPrinting[];
    }

    console.log('downloading card printings');
    const printings = (await Promise.all([PrintingType.Original, PrintingType.Reprint].map(fetchPrintingsAsync))).flat();

    fs.mkdirSync(path.dirname(responseCachePath), { recursive: true });
    fs.writeFileSync(responseCachePath, JSON.stringify(printings));
    console.log(`saved the response to ${path.relative(projectRoot, responseCachePath)} (\`npm run fetch-cards -- --from <file>\` reads it again)`);

    return printings;
}

// ############################# Asking #############################

/**
 * Asks questions in the terminal, a line per answer. It reads the lines itself (Node's readline module does not
 * type-check with the @types/node and TypeScript versions of the repository); the terminal handles editing a line, and
 * Ctrl+C, which stops the run before anything has been written. So does the end of the input (Ctrl+D, or Ctrl+Z then
 * Enter on Windows).
 */
class TerminalPrompt {
    private buffered = '';
    private ended = false;
    private waiting: { resolve: (line: string) => void; reject: (error: Error) => void } | null = null;
    private readonly onData = (chunk: string) => {
        this.buffered += chunk;
        this.deliver();
    };

    private readonly onEnd = () => {
        this.ended = true;
        this.deliver();
    };

    private listening = false;

    public readonly ask: Ask = (question) => {
        process.stdout.write(question);
        if (!this.listening) {
            this.listening = true;
            process.stdin.setEncoding('utf8');
            process.stdin.on('data', this.onData);
            process.stdin.on('end', this.onEnd);
        }
        process.stdin.resume();

        return new Promise((resolve, reject) => {
            this.waiting = { resolve, reject };
            this.deliver();
        });
    };

    private deliver() {
        const newline = this.buffered.indexOf('\n');
        if (this.waiting == null || (newline === -1 && !this.ended)) {
            return;
        }

        const { resolve, reject } = this.waiting;
        this.waiting = null;
        process.stdin.pause();

        if (newline === -1 && this.buffered === '') {
            reject(new ReconcileStoppedError('Stopped at the end of the input: nothing has been written.'));
            return;
        }

        // a line, or, at the end of the input, what is left of one
        const end = newline === -1 ? this.buffered.length : newline;
        const line = this.buffered.slice(0, end).replace(/\r$/, '');
        this.buffered = this.buffered.slice(end + 1);
        resolve(line);
    }

    public close() {
        process.stdin.off('data', this.onData);
        process.stdin.off('end', this.onEnd);
        process.stdin.pause();
    }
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

/** The first file whose content differs between two renderings of the card data, or null if they are the same. */
function firstDifference(a: Map<string, string>, b: Map<string, string>): string | null {
    for (const file of new Set([...a.keys(), ...b.keys()])) {
        if (a.get(file) !== b.get(file)) {
            return file;
        }
    }
    return null;
}

/** The official card that replaces a mock. */
function officialCardOf(mock: IMockToReplace, officialCards: CardDataFile[]): CardDataFile {
    const card = findCardOfMock(buildMockCard(mock.mock.value), officialCards)?.card;
    if (card == null) {
        throw new Error(`${mock.mock.path} matches no official card. This is a bug in fetch-cards: nothing has been written`);
    }
    return card;
}

/** Removes a mock's file, and its set's folder if that is left empty. */
function removeMockFile(mockPath: string) {
    const file = path.join(projectRoot, mockPath);
    fs.rmSync(file);
    const folder = path.dirname(file);
    if (fs.readdirSync(folder).length === 0) {
        fs.rmdirSync(folder);
    }
}

// ############################# The run #############################

/**
 * Stage 2: the patches that resolve the differences between the mocks FFG has published and their official cards,
 * asking a person if there is anything to ask.
 */
async function resolveAsync(published: IMockToReplace[], next: ICardDataSources, prompt: TerminalPrompt | null) {
    const buildOfficialCards = (patches: ICardDataPatches) => officialCardsOf(buildCardData(next, patches));
    const built = buildCardData(next, cardDataPatches);
    const officialCards = officialCardsOf(built);

    // every other card has to be complete before anything is asked, since no answer can change it
    checkCardData(built, new Set(published.map((mock) => officialCardOf(mock, officialCards).internalName)));

    if (!needsAnswers(published, officialCards)) {
        return emptyPatchAdditions();
    }

    if (prompt == null) {
        console.log('\nThese mocks are official cards now, and differ from them:');
        for (const line of describeDifferences(published, officialCards)) {
            console.log(line);
        }
        for (const mock of published.filter((candidate) => !candidate.byName)) {
            console.log(`${mock.mock.path} has the printing of FFG's ${officialCardOf(mock, officialCards).internalName}, which has another name`);
        }
        throw new ReconcileStoppedError('fetch-cards asks how to resolve each difference before it replaces a mock, so it needs a terminal: run it in one. Nothing has been written.');
    }

    return await resolveMockDifferencesAsync(published, cardDataPatches, buildOfficialCards, prompt.ask, console.log);
}

async function mainAsync(prompt: TerminalPrompt | null) {
    const fromFile = optionValue('--from');
    const retire = new Set((optionValue('--retire') ?? '').split(',').filter((id) => id !== '')
        .map((id) => id.trim().padStart(10, '0')));

    const report = emptyFetchReport();

    // ##### 1. Compare

    // first, so a hand-edited file stops the run before anything is downloaded
    const current = loadCardDataSources();

    const allPrintings = await getPrintingsAsync(fromFile);
    const printings = filterKnownSets(allPrintings, report);
    checkCommittedSetsInResponse(current, printings, retire);
    const fetched = mapRecords(printings, report);
    console.log(`${allPrintings.length} printings (${printings.length} in known sets), ${fetched.length} card records`);

    const records = chooseRecords(fetched, current, report, retire);
    const recordSources = asSources(records, current);
    const published = findPublishedMocks(current.mocks, officialCardsOf(buildCardData({ ...recordSources, mocks: [], mockReprints: [] })), records);
    const publishedPaths = new Set(published.map(({ mock }) => mock.path));
    const next: ICardDataSources = { ...recordSources, mocks: current.mocks.filter((mock) => !publishedPaths.has(mock.path)) };

    // ##### 2. Resolve

    const additions = published.length > 0 ? await resolveAsync(published, next, prompt) : emptyPatchAdditions();
    const generated = generateCardData(next, withPatchAdditions(cardDataPatches, additions));
    const officialCards = officialCardsOf(generated);

    const replaced = published.map((mock) => ({ mock, card: officialCardOf(mock, officialCards) }));
    const noteLines = describeMockChanges(published.map(({ mock }) => mock.value), officialCards);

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
    const patchFiles = renderPatchAdditions(patchesFolder, additions, (name) => officialCards.find((card) => card.internalName === name)?.types ?? []);
    const implementationEdits = planImplementationEdits(projectRoot, replaced.map(({ mock, card }) => ({
        mockName: buildMockCard(mock.mock.value).internalName,
        officialId: card.id,
        officialName: card.internalName,
    })));

    if (replaced.length > 0 && prompt != null) {
        console.log(`\nAll differences are resolved. Nothing has been written yet. Writing replaces ${replaced.length} mock(s) with their official cards${hasPatchAdditions(additions) ? `, adds patches to ${[...patchFiles.keys()].map((file) => path.basename(file)).join(', ')}` : ''}, and updates ${implementationEdits.files.size} implementation or spec file(s).`);
        if (noteLines.length > 0) {
            console.log(`The PR description will need this note:\n${renderNote(noteLines)}`);
        }
        if (await askChoiceAsync(prompt.ask, console.log, 'Write these changes? (y/n) ', ['y', 'n']) === 'n') {
            throw new ReconcileStoppedError('Stopped: nothing has been written.');
        }
    }

    // ##### 3. Write

    applyOfficialFiles(officialFolder, plan);
    for (const [file, text] of patchFiles) {
        fs.writeFileSync(file, text);
    }
    for (const { mock } of published) {
        removeMockFile(mock.path);
    }
    for (const [file, text] of implementationEdits.files) {
        fs.writeFileSync(file, text);
    }

    // test/json is generated from the files as written, so it is always what a build makes of them
    const written = generateCardData(loadCardDataSources(), loadCardDataPatches());
    const difference = firstDifference(renderCardData(written), renderCardData(generated));
    if (difference != null) {
        throw new Error(`card-data/ as written does not generate the card data fetch-cards worked out (${difference} differs). This is a bug in fetch-cards: test/json has not been written`);
    }
    await writeCardDataAsync(outputFolder, written, computeCardDataHash());

    console.log(`\ncard-data/official: ${plan.write.size} file(s) written, ${plan.remove.length} removed`);
    console.log(`${written.cards.length} card files written to ${path.relative(projectRoot, outputFolder)} (${written.officialCardCount} official cards, ${written.mockCardNames.length} mocks, and tokens)`);

    if (previous != null) {
        const { changes, changedNames } = compareCardData(previous, written);
        printSection('Changes to the card data', changes);
        printSection('Changes to FFG\'s records that the card data does not show (a patch or the mapping covers them)', compareRecords(current, next, changedNames));
        if (changes.length === 0) {
            console.log('\nThe card data has not changed.');
        }
    }

    printSection('Changes to the sets (card-data/official/sets.ts)', compareSets(current.sets, next.sets));
    printSection('Files rewritten although their records have not changed (the way card-data/official is written has changed)', unchangedRecordFiles);
    printSection('Listed by FFG without a cardUID yet, so left out (cards FFG is still entering: fetch again once they have one)', report.incomplete);
    printSection('Mocks replaced by their official cards', replaced.map(({ mock, card }) => `${mock.mock.path}: ${card.internalName} (${card.id})`));
    printSection(
        'Text that differs from the mock\'s in more than punctuation and reminder text (read it: a change to what an ability does is only shown here)',
        replaced.flatMap(({ mock, card }) => {
            const fields = findTextChanges(mock.mock.value, card);
            return fields.length > 0 ? [`${card.internalName}: ${fields.join(', ')}`] : [];
        })
    );
    printSection('Left for you to do in the replaced cards\' implementations and specs', implementationEdits.todo);
    printSection('Mocks FFG has not published, in a set it has published cards of (check that each mock is right)', findLeftoverMocks(next.mocks, published, next.sets));
    printSection('Committed records FFG no longer lists, kept (`--retire <id>` removes one FFG has dropped for good)', report.missing);
    printSection('Committed records FFG no longer lists, removed: FFG lists their printings under another record now', report.replaced);
    printSection('Committed records removed with --retire', report.retired);
    printSection('Patches the official data no longer needs (delete them from card-data/patches)', written.report.obsolete);
    if (written.report.obsolete.length === 0) {
        console.log('\nEvery patch in card-data/patches is still needed.');
    }
    printSection('Notes', [...report.notes, ...written.report.notes]);

    if (noteLines.length > 0) {
        fs.mkdirSync(path.dirname(noteCachePath), { recursive: true });
        fs.writeFileSync(noteCachePath, renderNote(noteLines) + '\n');
        console.log(`\nPut this note in the PR description (saved as ${path.relative(projectRoot, noteCachePath)}). CI checks it, and \`npm run check-mock-changes -- --base origin/main\` prints the note for every mock the branch removes:\n\n${renderNote(noteLines)}`);
    } else {
        fs.rmSync(noteCachePath, { force: true });
    }
}

const interactive = process.stdin.isTTY === true && process.stdout.isTTY === true;
const prompt = interactive ? new TerminalPrompt() : null;

mainAsync(prompt)
    .catch((error) => {
        console.error(error instanceof Error ? error.message : error);
        process.exitCode = 1;
    })
    .finally(() => prompt?.close());

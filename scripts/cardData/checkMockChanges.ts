/* eslint no-console:0 */
// `npm run check-mock-changes -- --base <commit> [--body-file <file>]`: when a PR removes mocks, checks that its
// description lists each difference that affects play between a removed mock and the official card that replaces it,
// as `fetch-cards` prints them (mockChanges.ts). A difference the PR keeps the mock's value of is a patch, in the
// diff, so it is not listed.
//
// It does not rely on `fetch-cards` having been used: it takes each mock the working tree has removed since it branched
// from the base (their merge base, so what the base has gained since is not counted), as it was then, and compares it
// with the card data the working tree generates, after patches. Deleting a mock by hand, or editing it first in the
// same PR, gives the same result. Without --body-file, it prints the note the PR needs. CI runs it on every PR
// (.github/workflows/mock-changes.yml), with the base the PR merges into.

import { execFileSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import type { IMockCard } from '../../card-data/defineCard';
import { optionValue } from './commandLine';
import { findCardOfMock } from './compareCards';
import type { ICardDataSources, ISourceFile } from './generate';
import { generateCardData, officialCardsOf } from './generate';
import { checkNote, describeMockChanges, describeNoteFailure, NoteFailureFormat, noteFailureTitle, renderNote } from './mockChanges';
import { buildMockCard, mockReprintsFileName } from './mocks';
import type { ModuleLoader } from './sources';
import { loadCardDataSources, requireFresh } from './sources';

const projectRoot = path.join(__dirname, '../..');

function git(root: string, args: string[]): string {
    return execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
}

/**
 * The mocks the working tree of the repository at `root` has removed since it branched from `base`, as they were then.
 * A mock moved to another file (its printing or its name corrected) is still a mock, so it is not one of them.
 * `loadModule` reads a file; the specs give their own, since they run without ts-node.
 */
export function loadRemovedMocks(base: string, current: ICardDataSources, root: string = projectRoot, loadModule: ModuleLoader = requireFresh): ISourceFile<IMockCard>[] {
    const branchPoint = git(root, ['merge-base', base, 'HEAD']).trim();
    const deletedFiles = git(root, ['diff', '--no-renames', '--name-only', '--diff-filter=D', branchPoint, '--', 'card-data/mocks'])
        .split('\n')
        .map((line) => line.trim())
        .filter((file) => file.endsWith('.ts') && file !== `card-data/mocks/${mockReprintsFileName}`);
    if (deletedFiles.length === 0) {
        return [];
    }

    // The branch point's card-data/ (but its official records, which no mock imports) goes in a folder laid out like
    // it, so the mocks' imports find the files they had, and they are loaded as the build loads them.
    const baseFiles = git(root, ['ls-tree', '-r', '--name-only', branchPoint, '--', 'card-data'])
        .split('\n')
        .map((line) => line.trim())
        .filter((file) => file !== '' && !file.startsWith('card-data/official/') && (file.startsWith('card-data/mocks/') ? deletedFiles.includes(file) : true));
    const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'check-mock-changes-'));
    try {
        for (const file of baseFiles) {
            const target = path.join(folder, file);
            fs.mkdirSync(path.dirname(target), { recursive: true });
            fs.writeFileSync(target, git(root, ['show', `${branchPoint}:${file}`]));
        }
        const removed = deletedFiles.map((file) => {
            try {
                return { path: file, value: loadModule(path.join(folder, file)).default as IMockCard };
            } catch (error) {
                throw new Error(`${file}, as it was at ${branchPoint.slice(0, 9)}, cannot be loaded: ${error instanceof Error ? error.message : String(error)}. A removed mock is loaded with the rest of card-data/ as it was then, so it can import only from card-data/.`);
            }
        });

        const remainingMocks = current.mocks.map(({ value }) => buildMockCard(value));
        return removed.filter(({ value }) => findCardOfMock(buildMockCard(value), remainingMocks) == null);
    } finally {
        fs.rmSync(folder, { recursive: true, force: true });
    }
}

function main() {
    const base = optionValue('--base');
    if (base == null) {
        throw new Error('Usage: npm run check-mock-changes -- --base <commit> [--body-file <file>]. The base is the commit the PR merges into, such as origin/main.');
    }
    const bodyFile = optionValue('--body-file');

    const current = loadCardDataSources();
    const removed = loadRemovedMocks(base, current);
    if (removed.length === 0) {
        console.log('No mock is removed: nothing to check.');
        return;
    }

    const lines = describeMockChanges(removed.map(({ value }) => value), officialCardsOf(generateCardData(current)));
    console.log(`Mocks removed: ${removed.map(({ path: file }) => file).join(', ')}`);

    if (bodyFile == null) {
        console.log(lines.length === 0
            ? 'Each removed mock agrees with its official card, once patched: the PR description needs no note.'
            : `The PR description needs this note:\n\n${renderNote(lines)}`);
        return;
    }

    const { missing, extra } = checkNote(lines, fs.readFileSync(bodyFile, 'utf8'));
    if (missing.length === 0 && extra.length === 0) {
        console.log(lines.length === 0
            ? 'Each removed mock agrees with its official card, once patched: the PR description needs no note.'
            : 'The PR description lists every accepted card data change.');
        return;
    }

    // A failing check on a PR shows only its name: in GitHub Actions, an annotation and the run's summary show what to
    // do on the run's page, without opening the log.
    if (process.env.GITHUB_ACTIONS === 'true') {
        console.log(`::error title=Mock Changes::${noteFailureTitle}: the run's summary has the section to put in it.`);
        const summaryFile = process.env.GITHUB_STEP_SUMMARY;
        if (summaryFile) {
            fs.appendFileSync(summaryFile, `${describeNoteFailure({ missing, extra }, lines, NoteFailureFormat.Markdown)}\n`);
        }
    }
    console.error(describeNoteFailure({ missing, extra }, lines, NoteFailureFormat.Text));
    process.exitCode = 1;
}

if (require.main === module) {
    try {
        main();
    } catch (error) {
        console.error(error instanceof Error ? error.message : error);
        process.exitCode = 1;
    }
}

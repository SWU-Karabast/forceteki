/* eslint no-console:0 */
// `npm run check-mock-changes -- --base <commit> [--body-file <file>]`: when a PR removes mocks, checks that its
// description lists each difference that affects play between a removed mock and the official card that replaces it,
// as `fetch-cards` prints them (mockChanges.ts). A difference the PR keeps the mock's value of is a patch, in the
// diff, so it is not listed.
//
// It does not rely on `fetch-cards` having been used: it takes each mock the base commit has and the working tree does
// not, as the base has it, and compares it with the card data the working tree generates, after patches. Deleting a
// mock by hand, or editing it first in the same PR, gives the same result. Without --body-file, it prints the note the
// PR needs. CI runs it on every PR (.github/workflows/mock-changes.yml), with the base the PR merges into.

import { execFileSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import type { IMockCard } from '../../card-data/defineCard';
import { optionValue } from './commandLine';
import { findCardOfMock } from './compareCards';
import type { ICardDataSources, ISourceFile } from './generate';
import { generateCardData, officialCardsOf } from './generate';
import { checkNote, describeMockChanges, renderNote } from './mockChanges';
import { buildMockCard, mockReprintsFileName } from './mocks';
import { loadCardDataSources, requireFresh } from './sources';

const projectRoot = path.join(__dirname, '../..');

function git(args: string[]): string {
    return execFileSync('git', args, { cwd: projectRoot, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
}

/**
 * The mocks the base commit has and the working tree does not, as the base has them. A mock moved to another file (its
 * printing or its name corrected) is still a mock, so it is not one of them.
 */
function loadRemovedMocks(base: string, current: ICardDataSources): ISourceFile<IMockCard>[] {
    const deletedFiles = git(['diff', '--no-renames', '--name-only', '--diff-filter=D', base, '--', 'card-data/mocks'])
        .split('\n')
        .map((line) => line.trim())
        .filter((file) => file.endsWith('.ts') && file !== `card-data/mocks/${mockReprintsFileName}`);
    if (deletedFiles.length === 0) {
        return [];
    }

    // The base's files go in a folder laid out like card-data/, so their imports find the base's defineCard.ts, and are
    // loaded as the build loads them.
    const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'check-mock-changes-'));
    let removed: ISourceFile<IMockCard>[];
    try {
        for (const file of ['card-data/defineCard.ts', ...deletedFiles]) {
            const target = path.join(folder, file);
            fs.mkdirSync(path.dirname(target), { recursive: true });
            fs.writeFileSync(target, git(['show', `${base}:${file}`]));
        }
        removed = deletedFiles.map((file) => ({ path: file, value: requireFresh(path.join(folder, file)).default as IMockCard }));
    } finally {
        fs.rmSync(folder, { recursive: true, force: true });
    }

    const remainingMocks = current.mocks.map(({ value }) => buildMockCard(value));
    return removed.filter(({ value }) => findCardOfMock(buildMockCard(value), remainingMocks) == null);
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

    const problems = [
        ...missing.map((line) => `  missing: ${line}`),
        ...extra.map((line) => `  not a change this PR makes: ${line}`),
    ];
    console.error(`The PR description does not list the accepted card data changes as they are:\n${problems.join('\n')}\n`);
    console.error(lines.length === 0
        ? 'Each removed mock agrees with its official card, once patched, so remove the "Accepted card data changes" section.'
        : `Put this section in the PR description, in place of any other:\n\n${renderNote(lines)}`);
    process.exitCode = 1;
}

try {
    main();
} catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
}

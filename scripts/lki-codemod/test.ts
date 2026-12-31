/**
 * The codemod's own tests: each fixture is a small card, transformed exactly as a real one would be, then formatted
 * as `--write` formats it and compared with the expected output beside it. Then the codemod runs again over its own
 * output, which must change nothing: a set already swept is swept again when the codemod changes.
 *
 *   npm run lki-codemod-test              run the fixtures
 *   npm run lki-codemod-test -- --update  rewrite the expected outputs (review the diff before committing it)
 *
 * Fixtures are loaded into the real project under `server/game/cards/__codemod_fixtures__/`, so they type-check
 * against the real engine, and their imports are written relative to that folder.
 *
 * Fixtures named `Switch…` are the switch mode's (`--switch`). Its output is type-checked against views: while the
 * engine's `Candidate` still gives a card, the test maps it to views in memory (`withViewCandidates`) for that check
 * and the reruns. The places the switch lists for a hand fix head the expected output, and after them the output's
 * compile errors, each at its line in the expected file. An output must compile wherever the switch lists nothing: a
 * fixture with errors and no hand fix fails. A rerun of the switch over its own output must change nothing, and
 * where the sweep leaves a fixture's input as it is, the sweep must leave its output too: a swept set stays swept
 * after the switch.
 */

import * as fs from 'fs';
import * as path from 'path';
import type { ESLint } from 'eslint';
import type { Diagnostic, Project, SourceFile } from 'ts-morph';
import { analyzeFile } from './analysis';
import { checkLoop } from './check';
import { buildStates, changedFiles, loadProject, ROOT } from './run';
import { switchFile, withViewCandidates } from './switch';

const FIXTURES = path.join(__dirname, 'fixtures');
const VIRTUAL_DIR = path.join(ROOT, 'server', 'game', 'cards', '__codemod_fixtures__');
const SWITCH_PREFIX = 'Switch';

let eslint: ESLint | null = null;

interface IOutcome {
    readonly failures: number;
    readonly unstable: number;
}

async function format(text: string, filePath: string): Promise<string> {
    // eslint is ESM-first; load it the way the repo's scripts do
    if (!eslint) {
        const { ESLint: Linter } = await import('eslint');
        eslint = new Linter({ cwd: ROOT, fix: true });
    }
    const [result] = await eslint.lintText(text, { filePath });
    return result.output ?? text;
}

/** Runs the codemod over the fixtures as loaded, and formats each one's new text as `--write` does. */
async function transform(sourceFiles: SourceFile[]): Promise<string[]> {
    const analyses = sourceFiles.map((sourceFile) => analyzeFile(sourceFile));
    const states = buildStates(analyses);
    checkLoop(states, () => undefined);
    const changed = changedFiles(analyses, states);
    const outputs: string[] = [];
    for (const sourceFile of sourceFiles) {
        const filePath = sourceFile.getFilePath();
        outputs.push(await format(changed.get(filePath) ?? sourceFile.getFullText(), filePath));
    }
    return outputs;
}

/** Runs the switch over the fixtures as loaded, and formats each one's new text as `--write` does. */
async function transformBySwitch(sourceFiles: SourceFile[]): Promise<string[]> {
    const outputs: string[] = [];
    for (const sourceFile of sourceFiles) {
        outputs.push(await format(switchFile(sourceFile)?.text ?? sourceFile.getFullText(), sourceFile.getFilePath()));
    }
    return outputs;
}

function load(project: Project, names: string[], texts: string[]): SourceFile[] {
    return names.map((name, index) => project.createSourceFile(path.join(VIRTUAL_DIR, `${name}.ts`), texts[index], { overwrite: true }));
}

/** A diagnostic's message, without the chain of details under it. */
function headMessage(diagnostic: Diagnostic): string {
    const text = diagnostic.getMessageText();
    return typeof text === 'string' ? text : text.getMessageText();
}

function firstMessage(sourceFile: SourceFile): string | null {
    const [error] = sourceFile.getPreEmitDiagnostics();
    return error ? `line ${error.getLineNumber()}: ${headMessage(error)}` : null;
}

/** Compares an output with the expected output, or rewrites the expected output. Returns whether it failed. */
function compare(name: string, actual: string, update: boolean): boolean {
    const expectedPath = path.join(FIXTURES, `${name}.expected.ts`);
    if (update) {
        fs.writeFileSync(expectedPath, actual);
        console.log(`[lki-codemod-test] updated ${name}`);
        return false;
    }
    const expected = fs.existsSync(expectedPath) ? fs.readFileSync(expectedPath, 'utf8') : null;
    if (expected === actual) {
        console.log(`[lki-codemod-test] PASS ${name}`);
        return false;
    }
    console.log(`[lki-codemod-test] FAIL ${name}${expected === null ? ' (no expected output; run with --update)' : ''}`);
    if (expected !== null) {
        const a = expected.split('\n');
        const b = actual.split('\n');
        for (let i = 0; i < Math.max(a.length, b.length); i++) {
            if (a[i] !== b[i]) {
                console.log(`  line ${i + 1}\n    expected: ${a[i] ?? '(none)'}\n    actual:   ${b[i] ?? '(none)'}`);
                break;
            }
        }
    }
    return true;
}

/** Whether a rerun gave back the same text; logs where it did not. */
function unchanged(name: string, first: string, second: string, what: string): boolean {
    if (first === second) {
        return true;
    }
    const a = first.split('\n');
    const b = second.split('\n');
    const line = a.findIndex((text, i) => text !== b[i]);
    console.log(`[lki-codemod-test] FAIL ${name}: ${what} changes its output, from line ${line + 1}\n` +
      `    first:  ${a[line] ?? '(none)'}\n    second: ${b[line] ?? '(none)'}`);
    return false;
}

/** The sweep's fixtures. `null` when an input does not compile as written. */
async function sweepFixtures(project: Project, names: string[], update: boolean): Promise<IOutcome | null> {
    const inputs = names.map((name) => fs.readFileSync(path.join(FIXTURES, `${name}.input.ts`), 'utf8'));
    let sourceFiles = load(project, names, inputs);

    // A fixture must compile as written: the codemod treats any error after its rewrite as caused by the rewrite.
    let broken = 0;
    for (const [index, sourceFile] of sourceFiles.entries()) {
        const error = firstMessage(sourceFile);
        if (error) {
            broken++;
            console.log(`[lki-codemod-test] FAIL ${names[index]}: the fixture does not compile as written: ${error}`);
        }
    }
    if (broken > 0) {
        return null;
    }

    const skipped = sourceFiles.map((sourceFile) => analyzeFile(sourceFile).skipped);
    const outputs = await transform(sourceFiles);
    let failures = 0;
    for (const [index, name] of names.entries()) {
        const header = skipped[index] ? `// skipped: ${skipped[index]}\n` : '';
        if (compare(name, header + outputs[index], update)) {
            failures++;
        }
    }

    // Again over its own output: nothing may change, not even a second note.
    sourceFiles = load(project, names, outputs);
    const rerun = await transform(sourceFiles);
    const unstable = names.filter((name, index) => !unchanged(name, outputs[index], rerun[index], 'a second run')).length;
    sourceFiles.forEach((sourceFile) => project.removeSourceFile(sourceFile));
    return { failures, unstable };
}

/** The switch mode's fixtures. `null` when an input does not compile as written. */
async function switchFixtures(project: Project, names: string[], update: boolean): Promise<IOutcome | null> {
    const inputs = names.map((name) => fs.readFileSync(path.join(FIXTURES, `${name}.input.ts`), 'utf8'));
    let sourceFiles = load(project, names, inputs);
    let broken = 0;
    for (const [index, sourceFile] of sourceFiles.entries()) {
        const error = firstMessage(sourceFile);
        if (error) {
            broken++;
            console.log(`[lki-codemod-test] FAIL ${names[index]}: the fixture does not compile as written: ${error}`);
        }
    }
    if (broken > 0) {
        return null;
    }

    // which inputs the sweep leaves as they are: it must leave their outputs too
    const swept: boolean[] = [];
    const sweptInputs = await transform(sourceFiles);
    for (const [index, sourceFile] of load(project, names, inputs).entries()) {
        swept.push(sweptInputs[index] === await format(inputs[index], sourceFile.getFilePath()));
    }

    sourceFiles = load(project, names, inputs);
    const notes = sourceFiles.map((sourceFile) => switchFile(sourceFile)?.notes ?? []);
    const outputs = await transformBySwitch(sourceFiles);

    // against views: the output's compile errors, then a second switch and the sweep, which must change nothing
    const restore = withViewCandidates(project);
    let failures = 0;
    let unstable = 0;
    try {
        sourceFiles = load(project, names, outputs);
        const errors = sourceFiles.map((sourceFile) => sourceFile.getPreEmitDiagnostics()
            .map((error) => ({ line: error.getLineNumber() ?? 0, message: headMessage(error) })));
        const rerun = await transformBySwitch(sourceFiles);
        const resweep = await transform(load(project, names, outputs));
        for (const [index, name] of names.entries()) {
            const headed = notes[index].length + errors[index].length;
            const header = [
                ...notes[index].map((note) => `hand fix, input line ${note.line}: ${note.why}`),
                ...errors[index].map((error) => `against views, line ${error.line + headed}: ${error.message}`)
            ].map((line) => `// ${line}\n`).join('');
            const silent = errors[index].length > 0 && notes[index].length === 0;
            if (silent) {
                console.log(`[lki-codemod-test] FAIL ${name}: the output does not compile against views, and the switch lists no hand fix: ` +
                  `line ${errors[index][0].line}: ${errors[index][0].message}`);
            }
            if (compare(name, header + outputs[index], update) || silent) {
                failures++;
            }

            const stable = unchanged(name, outputs[index], rerun[index], 'a second switch') &&
              (!swept[index] || unchanged(name, outputs[index], resweep[index], 'the sweep, which leaves its input as it is,'));
            if (!stable) {
                unstable++;
            }
        }
    } finally {
        load(project, names, inputs).forEach((sourceFile) => project.removeSourceFile(sourceFile));
        restore();
    }
    if (!update) {
        console.log(`[lki-codemod-test] ${swept.filter((leftAsItIs) => leftAsItIs).length} of ${names.length} switch fixtures have an input ` +
          'the sweep leaves as it is, and their outputs went through the sweep again');
    }
    return { failures, unstable };
}

async function main() {
    const update = process.argv.includes('--update');
    const all = fs.readdirSync(FIXTURES).filter((file) => file.endsWith('.input.ts'))
        .map((file) => file.replace(/\.input\.ts$/, ''));
    const project = loadProject();

    const sweep = await sweepFixtures(project, all.filter((name) => !name.startsWith(SWITCH_PREFIX)), update);
    const switched = sweep ? await switchFixtures(project, all.filter((name) => name.startsWith(SWITCH_PREFIX)), update) : null;
    if (!sweep || !switched) {
        process.exitCode = 1;
        return;
    }
    const failures = sweep.failures + switched.failures;
    const unstable = sweep.unstable + switched.unstable;
    if (!update) {
        console.log(`[lki-codemod-test] ${all.length - failures} of ${all.length} fixtures pass; ` +
          `${all.length - unstable} of ${all.length} unchanged by a second run`);
    }
    process.exitCode = failures + unstable > 0 ? 1 : 0;
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});

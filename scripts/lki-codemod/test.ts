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
 */

import * as fs from 'fs';
import * as path from 'path';
import type { ESLint } from 'eslint';
import type { SourceFile } from 'ts-morph';
import { analyzeFile } from './analysis';
import { checkLoop } from './check';
import { buildStates, changedFiles, loadProject, ROOT } from './run';

const FIXTURES = path.join(__dirname, 'fixtures');
const VIRTUAL_DIR = path.join(ROOT, 'server', 'game', 'cards', '__codemod_fixtures__');

let eslint: ESLint | null = null;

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

async function main() {
    const update = process.argv.includes('--update');
    const names = fs.readdirSync(FIXTURES).filter((file) => file.endsWith('.input.ts'))
        .map((file) => file.replace(/\.input\.ts$/, ''));
    const project = loadProject();

    let sourceFiles = names.map((name) => project.createSourceFile(path.join(VIRTUAL_DIR, `${name}.ts`),
        fs.readFileSync(path.join(FIXTURES, `${name}.input.ts`), 'utf8'), { overwrite: true }));

    // A fixture must compile as written: the codemod treats any error after its rewrite as caused by the rewrite.
    let failures = 0;
    for (const [index, sourceFile] of sourceFiles.entries()) {
        const errors = sourceFile.getPreEmitDiagnostics();
        if (errors.length > 0) {
            failures++;
            const first = errors[0].getMessageText();
            console.log(`[lki-codemod-test] FAIL ${names[index]}: the fixture does not compile as written: ${typeof first === 'string' ? first : first.getMessageText()}`);
        }
    }
    if (failures > 0) {
        process.exitCode = 1;
        return;
    }

    const skipped = sourceFiles.map((sourceFile) => analyzeFile(sourceFile).skipped);
    const outputs = await transform(sourceFiles);

    for (const [index, name] of names.entries()) {
        const expectedPath = path.join(FIXTURES, `${name}.expected.ts`);
        const header = skipped[index] ? `// skipped: ${skipped[index]}\n` : '';
        const actual = header + outputs[index];

        if (update) {
            fs.writeFileSync(expectedPath, actual);
            console.log(`[lki-codemod-test] updated ${name}`);
            continue;
        }
        const expected = fs.existsSync(expectedPath) ? fs.readFileSync(expectedPath, 'utf8') : null;
        if (expected === actual) {
            console.log(`[lki-codemod-test] PASS ${name}`);
        } else {
            failures++;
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
        }
    }

    // Again over its own output: nothing may change, not even a second note.
    sourceFiles = names.map((name, index) => project.createSourceFile(path.join(VIRTUAL_DIR, `${name}.ts`), outputs[index], { overwrite: true }));
    const rerun = await transform(sourceFiles);
    let unstable = 0;
    for (const [index, name] of names.entries()) {
        if (rerun[index] !== outputs[index]) {
            unstable++;
            const a = outputs[index].split('\n');
            const b = rerun[index].split('\n');
            const line = a.findIndex((text, i) => text !== b[i]);
            console.log(`[lki-codemod-test] FAIL ${name}: a second run changes its output, from line ${line + 1}\n` +
              `    first:  ${a[line] ?? '(none)'}\n    second: ${b[line] ?? '(none)'}`);
        }
    }

    for (const sourceFile of sourceFiles) {
        project.removeSourceFile(sourceFile);
    }
    if (unstable > 0) {
        process.exitCode = 1;
    }
    if (!update) {
        console.log(`[lki-codemod-test] ${names.length - failures} of ${names.length} fixtures pass; ` +
          `${names.length - unstable} of ${names.length} unchanged by a second run`);
        process.exitCode = failures + unstable > 0 ? 1 : 0;
    }
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});

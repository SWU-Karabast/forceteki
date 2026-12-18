/**
 * LKI codemod (plan, step 3.2): routes card code's reads of cards through the card state getter. See README.md.
 *
 *   npm run lki-codemod                         report only: build/lki-codemod/report.md
 *   npm run lki-codemod -- --check              transform in memory and type-check, writing nothing
 *   npm run lki-codemod -- --write              transform, save, and run eslint --fix on the changed files
 *   npm run lki-codemod -- --sets <a> <b> …     limit to some card sets (`SOR`, or its folder `01_SOR`)
 *   npm run lki-codemod -- --files <a> <b> …    limit to some card files (paths or file names)
 *
 * `--check` and `--write` also leave the new text of each file they change under build/lki-codemod/preview/. A rerun
 * over files it has already swept changes nothing it did before, so a set can be swept again after the codemod is.
 */

import { execFileSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { Project } from 'ts-morph';
import type { IFileAnalysis } from './analysis';
import { analyzeFile, SkipReason } from './analysis';
import type { IFileState } from './check';
import { checkLoop } from './check';
import { withDelayedEffectNote } from './notes';
import { planFile } from './plan';
import { writeReport, writeTransformReport } from './report';

export const ROOT = path.resolve(__dirname, '..', '..');
const OUT_DIR = path.join(ROOT, 'build', 'lki-codemod');

interface IOptions {
    mode: 'report' | 'check' | 'write';
    sets: string[] | null;
    files: string[] | null;
}

function parseArgs(argv: string[]): IOptions {
    const options: IOptions = { mode: 'report', sets: null, files: null };
    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i];
        if (arg === '--check' || arg === '--write') {
            options.mode = arg === '--check' ? 'check' : 'write';
        } else if (arg === '--files' || arg === '--sets') {
            const values: string[] = [];
            while (i + 1 < argv.length && !argv[i + 1].startsWith('--')) {
                values.push(argv[++i]);
            }
            options[arg === '--files' ? 'files' : 'sets'] = values;
        } else {
            throw new Error(`Unknown argument '${arg}'`);
        }
    }
    return options;
}

export function loadProject(): Project {
    return new Project({ tsConfigFilePath: path.join(ROOT, 'tsconfig.json') });
}

/** The card set a card file is in: its folder under `cards/`, such as `01_SOR`. */
function setOf(filePath: string): string {
    return filePath.split('/server/game/cards/')[1]?.split('/')[0] ?? '';
}

export function cardFiles(project: Project, sets: string[] | null, only: string[] | null) {
    let files = project.getSourceFiles('server/game/cards/**/*.ts')
        .filter((file) => !file.getFilePath().endsWith('/cards/Index.ts'));
    if (sets) {
        const folders = [...new Set(files.map((file) => setOf(file.getFilePath())))].sort();
        const wanted = sets.map((set) => {
            const name = set.toUpperCase();
            const folder = folders.find((candidate) => candidate.toUpperCase() === name || candidate.toUpperCase().endsWith(`_${name}`));
            if (!folder) {
                throw new Error(`Unknown card set '${set}'; the sets are ${folders.join(', ')}`);
            }
            return folder;
        });
        files = files.filter((file) => wanted.includes(setOf(file.getFilePath())));
    }
    if (!only) {
        return files;
    }
    return files.filter((file) => only.some((wanted) => file.getFilePath().endsWith(wanted.replace(/\\/g, '/')) ||
      path.basename(file.getFilePath(), '.ts') === path.basename(wanted, '.ts')));
}

export function buildStates(analyses: IFileAnalysis[]): IFileState[] {
    return analyses
        .filter((analysis) => !analysis.skipped && analysis.reads.length > 0)
        .map((analysis) => ({
            plan: planFile(analysis),
            original: analysis.sourceFile.getFullText(),
            sourceFile: analysis.sourceFile,
            hints: new Map(),
            excludedGroups: new Map<string, string>(),
            excludedReads: new Set<number>(),
            keptUses: new Map<number, Set<string>>(),
            cardValuedReverted: new Set<number>(),
            sameCopy: new Set<number>(),
            redone: new Set<number>(),
            repairs: {},
            result: null
        }));
}

/**
 * The new text of each file the codemod changes, by path: the swept files it rewrote, after the type-check loop,
 * and each file it skips for a delayed effect, with the note that says so.
 */
export function changedFiles(analyses: IFileAnalysis[], states: IFileState[]): Map<string, string> {
    const changed = new Map<string, string>();
    for (const state of states) {
        if (state.result && state.result.text !== state.original) {
            changed.set(state.plan.path, state.result.text);
        }
    }
    for (const analysis of analyses) {
        const noted = analysis.skipped === SkipReason.DelayedEffect ? withDelayedEffectNote(analysis.sourceFile) : null;
        if (noted !== null) {
            changed.set(analysis.sourceFile.getFilePath(), noted);
        }
    }
    return changed;
}

function main() {
    const options = parseArgs(process.argv.slice(2));
    const started = Date.now();
    const log = (line: string) => console.log(line);
    const project = loadProject();
    const files = cardFiles(project, options.sets, options.files);
    log(`[lki-codemod] analyzing ${files.length} card files…`);

    const analyses: IFileAnalysis[] = files.map((file) => analyzeFile(file));
    fs.mkdirSync(OUT_DIR, { recursive: true });
    log(writeReport(analyses, OUT_DIR, ROOT));

    if (options.mode !== 'report') {
        const states = buildStates(analyses);
        const outcome = checkLoop(states, log);
        log(writeTransformReport(states, outcome, OUT_DIR, ROOT));
        if (outcome.unresolved.length > 0) {
            log('[lki-codemod] some rewritten files do not compile: a bug in the codemod (see "Unresolved errors" in the report)');
            process.exitCode = 1;
        }

        // the new text of each changed file, for review without touching the card files
        const changed = changedFiles(analyses, states);
        const previewDir = path.join(OUT_DIR, 'preview');
        fs.rmSync(previewDir, { recursive: true, force: true });
        for (const [filePath, text] of changed) {
            const target = path.join(previewDir, path.relative(ROOT, filePath));
            fs.mkdirSync(path.dirname(target), { recursive: true });
            fs.writeFileSync(target, text);
        }
        const notedFiles = [...changed.keys()].filter((filePath) => !states.some((state) => state.plan.path === filePath)).length;
        log(`[lki-codemod] ${changed.size} files change, ${notedFiles} of them only by the note on a delayed effect`);

        if (options.mode === 'write') {
            for (const [filePath, text] of changed) {
                fs.writeFileSync(filePath, text);
            }
            log(`[lki-codemod] wrote ${changed.size} files; running eslint --fix on them…`);
            const relativePaths = [...changed.keys()].map((filePath) => path.relative(ROOT, filePath));
            for (let i = 0; i < relativePaths.length; i += 100) {
                try {
                    execFileSync(process.execPath, [path.join(ROOT, 'node_modules', 'eslint', 'bin', 'eslint.js'), '--fix', '--quiet', ...relativePaths.slice(i, i + 100)],
                        { cwd: ROOT, stdio: 'inherit' });
                } catch {
                    log('[lki-codemod] eslint reported problems it could not fix; see above');
                }
            }
        }
    }
    log(`[lki-codemod] done in ${Math.round((Date.now() - started) / 1000)}s; report: ${path.relative(ROOT, path.join(OUT_DIR, 'report.md'))}`);
}

if (require.main === module) {
    main();
}

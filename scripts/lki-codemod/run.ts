/**
 * LKI codemod (plan, step 3.2): routes card code's reads of cards through the card state getter. See README.md.
 *
 *   npm run lki-codemod                         report only: build/lki-codemod/report.md
 *   npm run lki-codemod -- --check              transform in memory and type-check, writing nothing
 *   npm run lki-codemod -- --write              transform, save, and run eslint --fix on the changed files
 *   npm run lki-codemod -- --sets <a> <b> …     limit to some card sets (`SOR`, or its folder `01_SOR`)
 *   npm run lki-codemod -- --files <a> <b> …    limit to some card files (paths or file names)
 *   npm run lki-codemod -- --switch …           the switch of selector candidates to views (D-38) in place of the
 *                                               sweep, with the same options: build/lki-codemod/switch-report.md
 *   npm run lki-codemod -- --swept              `--check` over the swept sets (`sweptSets.json`), failing and naming
 *                                               the files if it would change any (`npm run lki-codemod-swept`, run by CI)
 *
 * `--check` and `--write` also leave the new text of each file they change under build/lki-codemod/preview/. A rerun
 * over files it has already swept changes nothing it did before, so a set can be swept again after the codemod is.
 */

import { execFileSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { Project } from 'ts-morph';
import type { SourceFile } from 'ts-morph';
import type { IFileAnalysis } from './analysis';
import { analyzeFile, SkipReason } from './analysis';
import type { IFileState } from './check';
import { checkLoop } from './check';
import { notesWithoutFinalForm, withDelayedEffectNote } from './notes';
import { planFile } from './plan';
import { writeReport, writeSwitchReport, writeTransformReport } from './report';
import sweptSets from './sweptSets.json';
import type { ISwitchResult } from './switch';
import { checkSwitched, switchFile } from './switch';

/**
 * The card sets the sweep has rewritten (plan, step 3.2), as `--sets` takes them. `--swept`, which CI runs, fails when
 * the codemod would change any of their files, so that a change to the codemod, the engine or a swept card cannot leave
 * a swept set needing another sweep unnoticed. `eslint.config.mjs` reads the same list, to turn on the rules that apply
 * only to swept sets. The PR that sweeps a set adds it to `sweptSets.json`.
 */
const SWEPT_SETS: readonly string[] = sweptSets;

export const ROOT = path.resolve(__dirname, '..', '..');
const OUT_DIR = path.join(ROOT, 'build', 'lki-codemod');

type Mode = 'report' | 'check' | 'write';

interface IOptions {
    mode: Mode;
    sets: string[] | null;
    files: string[] | null;

    /** The switch of selector candidates to views (D-38) in place of the sweep. */
    switch: boolean;

    /** Check the swept sets, and fail if the codemod would change any of their files. */
    swept: boolean;
}

function parseArgs(argv: string[]): IOptions {
    const options: IOptions = { mode: 'report', sets: null, files: null, switch: false, swept: false };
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
        } else if (arg === '--switch') {
            options.switch = true;
        } else if (arg === '--swept') {
            options.swept = true;
        } else {
            throw new Error(`Unknown argument '${arg}'`);
        }
    }
    if (options.swept) {
        if (options.sets || options.files || options.mode === 'write' || options.switch) {
            throw new Error('--swept checks the sweep over every swept set as it is, so it takes no --sets, --files, --write or --switch');
        }
        options.sets = [...SWEPT_SETS];
        options.mode = 'check';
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
        .filter((analysis) => !analysis.skipped && (analysis.reads.length > 0 || analysis.otherLiveReads.length > 0))
        .map((analysis) => ({
            plan: planFile(analysis),
            original: analysis.sourceFile.getFullText(),
            sourceFile: analysis.sourceFile,
            hints: new Map(),
            excludedGroups: new Map<string, string>(),
            excludedReads: new Set<number>(),
            keptUses: new Map<number, Set<string>>(),
            cardValuedReverted: new Set<number>(),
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

/** The switch's results for the card files it applies to: every file but those that are not cards. */
export function switchResults(files: SourceFile[]): ISwitchResult[] {
    return files.map((file) => switchFile(file)).filter((result) => result !== null);
}

/** The sweep: the report, and with `--check` or `--write` the new text of each file it changes. */
function sweep(files: SourceFile[], mode: Mode, log: (line: string) => void): Map<string, string> | null {
    log(`[lki-codemod] analyzing ${files.length} card files…`);
    const analyses: IFileAnalysis[] = files.map((file) => analyzeFile(file));
    log(writeReport(analyses, OUT_DIR, ROOT));
    if (mode === 'report') {
        return null;
    }

    const states = buildStates(analyses);
    const outcome = checkLoop(states, log);
    log(writeTransformReport(states, outcome, OUT_DIR, ROOT));
    if (outcome.unresolved.length > 0) {
        log('[lki-codemod] some rewritten files do not compile: a bug in the codemod (see "Unresolved errors" in the report)');
        process.exitCode = 1;
    }
    const changed = changedFiles(analyses, states);
    const notedFiles = [...changed.keys()].filter((filePath) => !states.some((state) => state.plan.path === filePath)).length;
    log(`[lki-codemod] ${changed.size} files change, ${notedFiles} of them only by the note on a delayed effect`);
    return changed;
}

/**
 * The switch to views: its report, and with `--check` or `--write` the new text of each file it changes, which
 * `--check` type-checks against views.
 */
function switchToViews(project: Project, files: SourceFile[], mode: Mode, log: (line: string) => void): Map<string, string> | null {
    log(`[lki-codemod] switching the selector callbacks of ${files.length} card files…`);
    const results = switchResults(files);
    const changed = results.filter((result) => result.text !== result.original);
    const errors = mode === 'report' ? null : checkSwitched(project, changed);
    log(writeSwitchReport(results, errors, OUT_DIR, ROOT));
    return mode === 'report' ? null : new Map(changed.map((result) => [result.path, result.text]));
}

/**
 * Fails, naming each note, when a note in the swept sets' card files has no final-form line after its line pointing
 * to the guide. A rerun never adds the line to a note already there, so the sweep's check above cannot see one written
 * by hand without it. Reads the files as they are on disk: the sweep has left its own text in the project.
 */
function checkFinalForms(files: SourceFile[], log: (line: string) => void): void {
    const missing = files.flatMap((file) => notesWithoutFinalForm(fs.readFileSync(file.getFilePath(), 'utf8'))
        .map((line) => `${path.relative(ROOT, file.getFilePath()).replace(/\\/g, '/')}:${line}`));
    if (missing.length === 0) {
        log('[lki-codemod] every note in the swept sets ends with its final-form line');
        return;
    }
    log(`[lki-codemod] FAIL: ${missing.length} notes in the swept sets have no final-form line after the line that points to the guide ` +
      '(scripts/lki-codemod/README.md, "Swept sets stay swept"):');
    for (const where of missing) {
        log(`  ${where}`);
    }
    process.exitCode = 1;
}

function main() {
    const options = parseArgs(process.argv.slice(2));
    const started = Date.now();
    const log = (line: string) => console.log(line);
    const project = loadProject();
    const files = cardFiles(project, options.sets, options.files);
    fs.mkdirSync(OUT_DIR, { recursive: true });

    const changed = options.switch ? switchToViews(project, files, options.mode, log) : sweep(files, options.mode, log);
    if (changed) {
        // the new text of each changed file, for review without touching the card files
        const previewDir = path.join(OUT_DIR, 'preview');
        fs.rmSync(previewDir, { recursive: true, force: true });
        for (const [filePath, text] of changed) {
            const target = path.join(previewDir, path.relative(ROOT, filePath));
            fs.mkdirSync(path.dirname(target), { recursive: true });
            fs.writeFileSync(target, text);
        }
    }

    if (changed && options.mode === 'write') {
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

    if (options.swept && changed && changed.size > 0) {
        log(`[lki-codemod] FAIL: the codemod would change ${changed.size} files of the swept sets (${SWEPT_SETS.join(', ')}), ` +
          'whose new text is under build/lki-codemod/preview/:');
        for (const filePath of changed.keys()) {
            log(`  ${path.relative(ROOT, filePath).replace(/\\/g, '/')}`);
        }
        log(`[lki-codemod] run \`npm run lki-codemod -- --sets ${SWEPT_SETS.join(' ')} --write\`, review the change and commit it ` +
          '(scripts/lki-codemod/README.md, "Swept sets stay swept")');
        process.exitCode = 1;
    } else if (options.swept) {
        log(`[lki-codemod] the swept sets (${SWEPT_SETS.join(', ')}) are swept: the codemod changes none of their files`);
    }
    if (options.swept) {
        checkFinalForms(files, log);
    }
    log(`[lki-codemod] done in ${Math.round((Date.now() - started) / 1000)}s; report: ` +
      `${path.relative(ROOT, path.join(OUT_DIR, options.switch ? 'switch-report.md' : 'report.md'))}`);
}

if (require.main === module) {
    main();
}

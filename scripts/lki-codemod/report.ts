/**
 * The report-only output: what the codemod would change in each file, and what it leaves and why.
 */

import * as fs from 'fs';
import * as path from 'path';
import type { ICardRead, IFileAnalysis } from './analysis';
import { ViewKind } from './cardMembers';
import type { ICheckOutcome, IFileState } from './check';

type Counts = Record<string, number>;

function count(counts: Counts, key: string, by = 1): void {
    counts[key] = (counts[key] ?? 0) + by;
}

function sorted(counts: Counts): [string, number][] {
    return Object.entries(counts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

/** Text for a table cell: a compile error can name a union type, whose `|` would end the cell. */
function cell(text: string): string {
    return text.replace(/\|/g, '\\|');
}

function table(title: string, counts: Counts, limit = 100): string[] {
    const rows = sorted(counts).slice(0, limit);
    return [`### ${title}`, '', '| | Reads |', '|---|---:|', ...rows.map(([key, n]) => `| ${cell(key)} | ${n} |`), ''];
}

/** Writes report.md and report.json, and returns a short summary for the console. */
export function writeReport(analyses: IFileAnalysis[], outDir: string, root: string): string {
    const relative = (analysis: IFileAnalysis) => path.relative(root, analysis.sourceFile.getFilePath()).replace(/\\/g, '/');

    const skipped: Counts = {};
    const byView: Counts = {};
    const byCandidate: Counts = {};
    const byTyping: Counts = {};
    const byMember: Counts = {};
    const byReceiver: Counts = {};
    const withoutCardStates: Counts = {};
    const perFile: { file: string; reads: number; lastKnown: number; current: number; cardValued: number; noCardStates: number }[] = [];

    let readCount = 0;
    for (const analysis of analyses) {
        if (analysis.skipped) {
            count(skipped, analysis.skipped);
            continue;
        }
        if (analysis.reads.length === 0) {
            continue;
        }
        const tally = { lastKnown: 0, current: 0, cardValued: 0, noCardStates: 0 };
        for (const read of analysis.reads) {
            readCount++;
            count(byView, read.view);
            count(byCandidate, read.candidate ?? 'not a candidate');
            count(byTyping, read.receiverTyping);
            count(byReceiver, read.receiverText.length > 40 ? `${read.receiverText.slice(0, 37)}...` : read.receiverText);
            count(byMember, `${read.member}${read.called ? '()' : ''} → ${read.view}`);
            if (read.view === ViewKind.LastKnown) {
                tally.lastKnown++;
            } else if (read.view === ViewKind.Current) {
                tally.current++;
            } else {
                tally.cardValued++;
            }
            if (!read.cardStatesInScope && read.view !== 'cardValued') {
                tally.noCardStates++;
                count(withoutCardStates, read.enclosingMethod ?? '(outside any method)');
            }
        }
        perFile.push({ file: relative(analysis), reads: analysis.reads.length, ...tally });
    }

    const swept = analyses.filter((analysis) => !analysis.skipped);
    const touched = perFile.length;
    const lines = [
        '# LKI codemod: report',
        '',
        `${analyses.length} card files: ${swept.length} swept, ${analyses.length - swept.length} skipped. ` +
        `${touched} of the swept files read a card, ${readCount} reads in all.`,
        '',
        ...table('Skipped files', skipped),
        ...table('Reads by view', byView),
        ...table('Reads by how the card was reached', byCandidate),
        ...table('Reads by receiver typing', byTyping),
        ...table('Reads by receiver (top 40)', byReceiver, 40),
        ...table('Reads where `cardStates` is not in scope, by method', withoutCardStates),
        ...table('Reads by member and view', byMember),
        '### Per file',
        '',
        '| File | Reads | Last-known | Current | Card-valued (left live) | No `cardStates` in scope |',
        '|---|---:|---:|---:|---:|---:|',
        ...perFile.sort((a, b) => a.file.localeCompare(b.file))
            .map((f) => `| ${f.file} | ${f.reads} | ${f.lastKnown} | ${f.current} | ${f.cardValued} | ${f.noCardStates} |`),
        ''
    ];
    fs.writeFileSync(path.join(outDir, 'report.md'), lines.join('\n'));
    fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify({
        files: analyses.length, swept: swept.length, touched, reads: readCount,
        skipped, byView, byCandidate, byTyping, withoutCardStates, byMember, perFile,
        skippedFiles: analyses.filter((a) => a.skipped).map((a) => ({ file: relative(a), reason: a.skipped }))
    }, null, 1));

    return [
        `[lki-codemod] ${analyses.length} card files, ${swept.length} swept, ${touched} read a card, ${readCount} reads`,
        `[lki-codemod] by view: ${sorted(byView).map(([k, n]) => `${k} ${n}`)
            .join(', ')}`,
        `[lki-codemod] candidates: ${sorted(byCandidate).map(([k, n]) => `${k} ${n}`)
            .join(', ')}`,
        `[lki-codemod] no cardStates in scope: ${sorted(withoutCardStates).slice(0, 8)
            .map(([k, n]) => `${k} ${n}`)
            .join(', ')}`,
        `[lki-codemod] skipped: ${sorted(skipped).map(([k, n]) => `${n} ${k.split(':')[0]}`)
            .join(', ')}`
    ].join('\n');
}

export function describeRead(read: ICardRead): string {
    return `${read.receiverText}.${read.member}${read.called ? '()' : ''} → ${read.view}${read.candidate ? ` (${read.candidate})` : ''}`;
}

/** Line number (1-based) of an offset in a text. */
function lineAt(text: string, offset: number): number {
    let line = 1;
    for (let i = 0; i < offset && i < text.length; i++) {
        if (text.charCodeAt(i) === 10) {
            line++;
        }
    }
    return line;
}

/** Appends what the transformation did to report.md and writes transform.json. Returns a console summary. */
export function writeTransformReport(states: IFileState[], outcome: ICheckOutcome, outDir: string, root: string): string {
    const relative = (state: IFileState) => path.relative(root, state.plan.path).replace(/\\/g, '/');
    const repairs: Counts = {};
    const exclusions: Counts = {};
    const methods: Counts = {};
    const candidatesLeft: Counts = {};
    let rewritten = 0;
    let cardValued = 0;
    let excluded = 0;
    let locals = 0;
    let changedFiles = 0;
    const excludedRows: string[] = [];

    for (const state of states) {
        const result = state.result;
        if (!result) {
            continue;
        }
        for (const [key, n] of Object.entries(state.repairs)) {
            count(key.startsWith('excluded') ? exclusions : repairs, key, n);
        }
        rewritten += result.rewritten.length;
        cardValued += result.rewritten.filter((read) => read.cardValued).length;
        excluded += result.excluded.length;
        locals += result.locals;
        if (result.text !== state.original) {
            changedFiles++;
        }
        result.methodsGivenParameter.forEach((name) => count(methods, name));
        for (const { read, reason } of result.excluded) {
            excludedRows.push(`| ${relative(state)}:${lineAt(state.original, read.access.start)} | \`${cell(read.receiverText)}.${read.member}\` | ` +
              `${read.candidate ?? ''} | ${cell(reason)} |`);
            if (read.candidate) {
                count(candidatesLeft, reason.split(':')[0]);
            }
        }
    }

    const lines = [
        '',
        '## Transformation',
        '',
        `${rewritten} reads rewritten in ${changedFiles} files, ${locals} of them through a local and ${cardValued} of them card-valued ` +
        `members whose value is only read in turn. ${excluded} reads left as they are. ` +
        `Type-check passes: ${outcome.passes}. Unresolved errors: ${outcome.unresolved.length}.`,
        '',
        ...table('Repairs made from type errors', repairs),
        ...table('Groups excluded, by cause', exclusions),
        ...table('Methods given the `cardStates` parameter', methods),
        ...table('Candidate reads left as they are (the selector lint rule allows the kept guards and flags the rest)', candidatesLeft),
        '### Reads left as they are',
        '',
        '| Where | Read | Candidate | Why |',
        '|---|---|---|---|',
        ...excludedRows,
        '',
        ...(outcome.unresolved.length > 0
            ? ['### Unresolved errors', '', ...outcome.unresolved.map((error) => `- ${path.relative(root, error.file)}: ${error.message}`), '']
            : [])
    ];
    fs.appendFileSync(path.join(outDir, 'report.md'), lines.join('\n'));
    fs.writeFileSync(path.join(outDir, 'transform.json'), JSON.stringify({
        rewritten, cardValued, excluded, locals, changedFiles, passes: outcome.passes, repairs, exclusions, methods, unresolved: outcome.unresolved
    }, null, 1));

    return [
        `[lki-codemod] rewrote ${rewritten} reads in ${changedFiles} files (${locals} through locals, ${cardValued} card-valued); left ${excluded}`,
        `[lki-codemod] repairs: ${sorted(repairs).map(([k, n]) => `${k} ${n}`)
            .join(', ') || 'none'}`,
        `[lki-codemod] exclusions: ${sorted(exclusions).slice(0, 6)
            .map(([k, n]) => `${n} × ${k}`)
            .join(' | ') || 'none'}`,
        `[lki-codemod] candidate reads left: ${sorted(candidatesLeft).map(([k, n]) => `${n} × ${k}`)
            .join(' | ') || 'none'}`,
        `[lki-codemod] unresolved errors: ${outcome.unresolved.length}`
    ].join('\n');
}

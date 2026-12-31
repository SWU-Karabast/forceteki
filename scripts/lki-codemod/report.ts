/**
 * The report-only output: what the codemod would change in each file, and what it leaves and why.
 */

import * as fs from 'fs';
import * as path from 'path';
import { Node } from 'ts-morph';
import type { ICardRead, IFileAnalysis, IUntypedRead } from './analysis';
import { insideCasts } from './analysis';
import { cardMembers, ViewKind } from './cardMembers';
import type { ICheckOutcome, IFileState } from './check';
import type { FinalForm } from './notes';
import { finalFormText, NoteKind, onOneLine } from './notes';
import type { IRange } from './plan';
import { argumentsOf, callbackArgumentsOf, cardValuedAccessesOf, finalViewsOf, inPlayIdUseOf, optionalTestOf } from './plan';
import type { IFinalFormWriter } from './render';
import { finalFormWriter, inPlayIdForm, missingMemberForm } from './render';
import type { ISwitchError, ISwitchResult } from './switch';

type Counts = Record<string, number>;

function count(counts: Counts, key: string, by = 1): void {
    // An own property only: a key can be a method's name, and `counts.constructor` would otherwise be Object's.
    counts[key] = (Object.prototype.hasOwnProperty.call(counts, key) ? counts[key] : 0) + by;
}

function total(counts: Counts): number {
    return Object.values(counts).reduce((sum, n) => sum + n, 0);
}

function sorted(counts: Counts): [string, number][] {
    return Object.entries(counts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

/** Text for a table cell: a compile error can name a union type, whose `|` would end the cell. */
function cell(text: string): string {
    return text.replace(/\|/g, '\\|');
}

function table(title: string, counts: Counts, limit = 100, counted = 'Reads'): string[] {
    const rows = sorted(counts).slice(0, limit);
    return [`### ${title}`, '', `| | ${counted} |`, '|---|---:|', ...rows.map(([key, n]) => `| ${cell(key)} | ${n} |`), ''];
}

/**
 * Roughly what a read on an untyped receiver becomes once D-40 is done, where the receiver is a card: the final form
 * a note on it would give (`render.ts`), for the sweep's note by hand (the migration guide's "Sweeping a set", step
 * 3). Its card is any card, as far as the narrowing goes. Given the file's in-play ids read on cards, and how a final
 * form writes the file's code.
 */
function untypedFinalForm(read: IUntypedRead, cardIds: ReadonlySet<Node>, finalForms: IFinalFormWriter): FinalForm {
    const node = (of: Node): IRange => ({ start: of.getStart(), end: of.getEnd() });

    const receiver = node(insideCasts(read.node.getExpression()));
    const call = read.node.getParent();
    const called = read.called && Node.isCallExpression(call);
    const args = called ? argumentsOf(call) : null;
    const test = optionalTestOf(called ? call : read.node);
    const tested = test ? node(test) : null;
    switch (read.kind) {
        case NoteKind.MissingMember:
            return missingMemberForm(read.member, finalForms.card(receiver), args ? finalForms.code(args) : null, (code) => finalForms.form(code, tested),
                finalForms.isView(receiver));
        case NoteKind.InPlayId:
            return inPlayIdForm(inPlayIdUseOf(read.node, cardIds), finalForms.shortened, `${onOneLine(read.receiverText)}.${read.member}`);
        default:
            return finalForms.form(finalForms.read({
                view: cardMembers.get(read.member)?.presence ? ViewKind.Current : ViewKind.LastKnown,
                receiver,
                member: read.member,
                receiverKind: 'card',
                args
            }), tested);
    }
}

/** Writes report.md and report.json, and returns a short summary for the console. */
export function writeReport(analyses: IFileAnalysis[], outDir: string, root: string): string {
    const relative = (analysis: IFileAnalysis) => path.relative(root, analysis.sourceFile.getFilePath()).replace(/\\/g, '/');

    const skipped: Counts = {};
    const byView: Counts = {};
    const candidateReads: Counts = {};
    const byTyping: Counts = {};
    const byMember: Counts = {};
    const byReceiver: Counts = {};
    const withoutCardStates: Counts = {};
    const cardValuedUses: Counts = {};
    const liveReads: Counts = {};
    const missingMembers: Counts = {};
    const perFile: { file: string; reads: number; lastKnown: number; current: number; cardValued: number; noCardStates: number }[] = [];

    let readCount = 0;
    for (const analysis of analyses) {
        if (analysis.skipped) {
            count(skipped, analysis.skipped);
            continue;
        }
        analysis.candidateReads.forEach((read) => count(candidateReads, read.candidate));
        analysis.reads.filter((read) => read.valueUse !== null).forEach((read) => count(cardValuedUses, read.valueUse.use));
        for (const read of analysis.otherLiveReads) {
            count(liveReads, read.kind);
            if (read.kind === NoteKind.MissingMember) {
                count(missingMembers, `${read.member}${read.called ? '()' : ''}`);
            }
        }
        if (analysis.reads.length === 0) {
            continue;
        }
        const tally = { lastKnown: 0, current: 0, cardValued: 0, noCardStates: 0 };
        for (const read of analysis.reads) {
            readCount++;
            count(byView, read.view);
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

    // members of `Card` read on other `any` receivers, which the codemod does not treat as cards, and `name` on the fixed
    // set's, each with the kind of note the read would get on a card, and its final form
    const untypedRead = (read: IUntypedRead) => `${read.receiverText}.${read.member}${read.called ? '()' : ''}`;
    const untypedReads = analyses.flatMap((analysis) => {
        if (analysis.untypedReads.length === 0) {
            return [];
        }
        const cardIds = new Set<Node>([...analysis.otherLiveReads, ...analysis.untypedReads].filter((read) => read.kind === NoteKind.InPlayId)
            .map((read) => read.node));
        const sourceFile = analysis.sourceFile;
        const finalForms = finalFormWriter(sourceFile.getFullText(), () => [], callbackArgumentsOf(sourceFile), cardValuedAccessesOf(sourceFile),
            finalViewsOf(sourceFile), sourceFile.getFilePath());
        return analysis.untypedReads.map((read) => ({
            file: relative(analysis),
            line: read.node.getStartLineNumber(),
            read: untypedRead(read),
            kind: read.kind,
            final: finalFormText(untypedFinalForm(read, cardIds, finalForms))
        }));
    });
    const untypedRows = untypedReads.map((read) => `| ${read.file}:${read.line} | \`${cell(read.read)}\` | ${read.kind} | ${cell(read.final)} |`);

    const swept = analyses.filter((analysis) => !analysis.skipped);
    const touched = perFile.length;
    const lines = [
        '# LKI codemod: report',
        '',
        `${analyses.length} card files: ${swept.length} swept, ${analyses.length - swept.length} skipped. ` +
        `${touched} of the swept files read a card, ${readCount} reads in all. ` +
        `${total(candidateReads)} reads of a candidate are left as they are, read directly (D-38).`,
        '',
        ...table('Skipped files', skipped),
        ...table('Reads by view', byView),
        ...table('Reads of a candidate, left as they are (D-38), by how the card was reached', candidateReads),
        ...table('Reads by receiver typing', byTyping),
        ...table('Reads by receiver (top 40)', byReceiver, 40),
        ...table('Reads where `cardStates` is not in scope, by method', withoutCardStates),
        ...table('Reads by member and view', byMember),
        ...table('Card-valued members left on the live card, by how their value is used (before the notes leave out those another read quotes)',
            cardValuedUses),
        ...table('Other reads left on the live card with a note of their own kind', liveReads),
        ...table('Members the views do not have, by member', missingMembers),
        '### Per file',
        '',
        '| File | Reads | Last-known | Current | Card-valued (left live) | No `cardStates` in scope |',
        '|---|---:|---:|---:|---:|---:|',
        ...perFile.sort((a, b) => a.file.localeCompare(b.file))
            .map((f) => `| ${f.file} | ${f.reads} | ${f.lastKnown} | ${f.current} | ${f.cardValued} | ${f.noCardStates} |`),
        '',
        '### Card members read on other untyped receivers',
        '',
        `${untypedRows.length} reads of a member of \`Card\` that the codemod does not treat as a card's and leaves as it is: on an ` +
        '`any` receiver outside the fixed set (plan, step 3.2), apart from `name`, which every game object has, or `name` on one in ' +
        'it (`context.target`), which may be a player\'s. Some are cards (`context.targets.friendlyUnit`) and some are not, ' +
        'which only a reader can tell; D-40 takes each read of a card off the live card as the note listed for it says (an in-play ' +
        'id, and a card-valued member compared with a card or whose cards are searched for one, at its flip; any other read ' +
        'before it), and a lint rule for direct reads (D-28) would find them too. ' +
        'Each is listed with the kind of note the sweep writes by hand above it where it is a card (the migration guide\'s ' +
        '"Sweeping a set", step 3): other read left on the live card for a member the views have, card-valued member used as a ' +
        'card for one handed to a system, compared with a card or whose cards are searched for one, member the views do not ' +
        'have, or in-play id compared by hand. A raw `printedPower` or `printedHp` is listed as a member the views do not have; ' +
        'its note says it is the value before overrides. The last column is the line the note ends with where it is a card: ' +
        'roughly what the read becomes once D-40 is done, as the codemod writes it in its own notes, narrowed as for any card ' +
        'and not type-checked, or what it is not known yet for.',
        '',
        '| Where | Read | Note a card would get | Final form, roughly |',
        '|---|---|---|---|',
        ...untypedRows,
        ''
    ];
    fs.writeFileSync(path.join(outDir, 'report.md'), lines.join('\n'));
    fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify({
        files: analyses.length, swept: swept.length, touched, reads: readCount,
        skipped, byView, candidateReads, byTyping, withoutCardStates, byMember, cardValuedUses, liveReads, missingMembers, perFile,
        skippedFiles: analyses.filter((a) => a.skipped).map((a) => ({ file: relative(a), reason: a.skipped })),
        untypedReads
    }, null, 1));

    return [
        `[lki-codemod] ${analyses.length} card files, ${swept.length} swept, ${touched} read a card, ${readCount} reads`,
        `[lki-codemod] by view: ${sorted(byView).map(([k, n]) => `${k} ${n}`)
            .join(', ')}`,
        `[lki-codemod] candidate reads left as they are (D-38): ${sorted(candidateReads).map(([k, n]) => `${k} ${n}`)
            .join(', ') || 'none'}`,
        `[lki-codemod] no cardStates in scope: ${sorted(withoutCardStates).slice(0, 8)
            .map(([k, n]) => `${k} ${n}`)
            .join(', ')}`,
        `[lki-codemod] skipped: ${sorted(skipped).map(([k, n]) => `${n} ${k.split(':')[0]}`)
            .join(', ')}`,
        `[lki-codemod] members of Card read on other untyped receivers, left for review: ${untypedRows.length}`
    ].join('\n');
}

export function describeRead(read: ICardRead): string {
    return `${read.receiverText}.${read.member}${read.called ? '()' : ''} → ${read.view}`;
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
    let rewritten = 0;
    let cardValued = 0;
    let excluded = 0;
    let locals = 0;
    let changedFiles = 0;
    const excludedRows: string[] = [];
    const assertedRows: string[] = [];
    const notesByKind: Counts = {};
    const notedReadsByKind: Counts = {};
    const notedMissingMembers: Counts = {};
    const noteRows: string[] = [];
    const notes: { file: string; line: number; kind: NoteKind; lines: readonly string[] }[] = [];

    for (const state of states) {
        const result = state.result;
        if (!result) {
            continue;
        }
        for (const note of result.notes) {
            count(notesByKind, note.kind);
            notes.push({ file: relative(state), line: lineAt(state.original, note.at), kind: note.kind, lines: note.lines });
            noteRows.push(`| ${relative(state)}:${lineAt(state.original, note.at)} | ${note.kind} | ${cell(note.lines[0].replace(/^\/\/ /, ''))} |`);
        }
        for (const read of result.notedReads) {
            count(notedReadsByKind, read.kind);
            if (read.kind === NoteKind.MissingMember) {
                count(notedMissingMembers, read.member);
            }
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
              `${cell(reason)} |`);
        }
        for (const read of result.rewritten) {
            const hint = state.hints.get(read.id);
            if (hint?.asserted) {
                assertedRows.push(`| ${relative(state)}:${lineAt(state.original, read.access.start)} | \`${cell(read.receiverText)}.${read.member}\` | ` +
                  `\`${hint.chain}\` |`);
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
        '### Reads left as they are',
        '',
        '| Where | Read | Why |',
        '|---|---|---|',
        ...excludedRows,
        '',
        '### Asserted where today\'s read is `undefined`',
        '',
        'Each read is of a member only some kinds of card have, on a card the original code did not narrow, and its value is ' +
        'used. Today it reads `undefined` on a card without the member; rewritten, it fails there. Check that the card ' +
        'always has it.',
        '',
        '| Where | Read | Assertion |',
        '|---|---|---|',
        ...assertedRows,
        '',
        ...table('Notes written, by kind', notesByKind, 100, 'Notes'),
        ...table('Reads the notes quote, by kind', notedReadsByKind),
        ...table('Members the views do not have, as the notes quote them', notedMissingMembers),
        '### Notes written',
        '',
        'Each note goes above the statement or property at the line given, in the file as it was. The sweep writes by hand ' +
        'only the notes for reads of cards on receivers the codemod cannot type (see the untyped reads above).',
        '',
        '| Where | Kind | First line |',
        '|---|---|---|',
        ...noteRows,
        '',
        ...(outcome.unresolved.length > 0
            ? ['### Unresolved errors', '', ...outcome.unresolved.map((error) => `- ${path.relative(root, error.file)}: ${error.message}`), '']
            : [])
    ];
    fs.appendFileSync(path.join(outDir, 'report.md'), lines.join('\n'));
    fs.writeFileSync(path.join(outDir, 'transform.json'), JSON.stringify({
        rewritten, cardValued, excluded, locals, changedFiles, passes: outcome.passes, repairs, exclusions, methods, unresolved: outcome.unresolved,
        notesByKind, notedReadsByKind, notedMissingMembers, notes
    }, null, 1));

    return [
        `[lki-codemod] rewrote ${rewritten} reads in ${changedFiles} files (${locals} through locals, ${cardValued} card-valued); left ${excluded}`,
        `[lki-codemod] notes written: ${sorted(notesByKind).map(([k, n]) => `${k} ${n}`)
            .join(', ') || 'none'}`,
        `[lki-codemod] repairs: ${sorted(repairs).map(([k, n]) => `${k} ${n}`)
            .join(', ') || 'none'}`,
        `[lki-codemod] exclusions: ${sorted(exclusions).slice(0, 6)
            .map(([k, n]) => `${n} × ${k}`)
            .join(' | ') || 'none'}`,
        `[lki-codemod] unresolved errors: ${outcome.unresolved.length}`
    ].join('\n');
}

/**
 * Writes switch-report.md and switch.json for the switch mode: what it rewrote, what it leaves for a hand fix, and with
 * `--check`, the errors the switched files have against views. Returns a short summary for the console.
 */
export function writeSwitchReport(results: readonly ISwitchResult[], errors: readonly ISwitchError[] | null, outDir: string, root: string): string {
    const relative = (filePath: string) => path.relative(root, filePath).replace(/\\/g, '/');
    const rewrites: Counts = {};
    for (const result of results) {
        result.rewrites.forEach((n, rewrite) => count(rewrites, rewrite, n));
    }
    const changed = results.filter((result) => result.text !== result.original);
    const callbacks = results.reduce((sum, result) => sum + result.callbacks, 0);
    const notes = results.flatMap((result) => result.notes.map((note) => ({ file: relative(result.path), ...note })));

    // an error in a callback whose declaration still hands it a card is the engine's to fix, not the card's
    const unswitched: Counts = {};
    const unswitchedErrors: ISwitchError[] = [];
    const handFixes: ISwitchError[] = [];
    for (const error of errors ?? []) {
        if (error.unswitchedCallback) {
            count(unswitched, `\`${error.unswitchedCallback}\``);
            unswitchedErrors.push(error);
        } else {
            handFixes.push(error);
        }
    }

    const lines = [
        '# LKI codemod: switch report',
        '',
        `${results.length} card files, ${callbacks} selector callbacks; ${changed.length} files change. ${notes.length} places are left for a hand fix` +
        (errors ? `, and the switched files have ${handFixes.length} compile errors against views.` : '. Run with `--check` to type-check the result against views.'),
        '',
        ...table('Rewrites', rewrites, 100, 'Times'),
        '### Left for a hand fix',
        '',
        '| Where | Code | Why |',
        '|---|---|---|',
        ...notes.map((note) => `| ${note.file}:${note.line} | \`${cell(note.code)}\` | ${cell(note.why)} |`),
        ''
    ];
    if (errors) {
        lines.push(
            '### Compile errors against views',
            '',
            '| Where | Error |',
            '|---|---|',
            ...handFixes.map((error) => `| ${relative(error.path)}:${error.line} | ${cell(error.message.slice(0, 200))} |`),
            '',
            ...table('Errors in callbacks the engine still hands a card (their declarations switch with the engine)', unswitched, 100, 'Errors'),
            '| Where | Callback | Error |',
            '|---|---|---|',
            ...unswitchedErrors.map((error) => `| ${relative(error.path)}:${error.line} | \`${error.unswitchedCallback}\` | ${cell(error.message.slice(0, 200))} |`),
            ''
        );
    }
    fs.writeFileSync(path.join(outDir, 'switch-report.md'), lines.join('\n'));
    fs.writeFileSync(path.join(outDir, 'switch.json'), JSON.stringify({
        files: results.length, callbacks, changed: changed.length, rewrites, notes,
        errors: handFixes.map((error) => ({ ...error, path: relative(error.path) })), unswitched,
        unswitchedErrors: unswitchedErrors.map((error) => ({ ...error, path: relative(error.path) }))
    }, null, 1));

    return [
        `[lki-codemod] switch: ${results.length} card files, ${callbacks} selector callbacks, ${changed.length} files change`,
        `[lki-codemod] switch rewrites: ${sorted(rewrites).map(([k, n]) => `${k} ${n}`)
            .join(', ') || 'none'}`,
        `[lki-codemod] switch: ${notes.length} places left for a hand fix` +
        (errors ? `; ${handFixes.length} compile errors against views, ${total(unswitched)} more in callbacks the engine still hands a card` : '')
    ].join('\n');
}

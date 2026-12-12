/**
 * Renders a file's new text from its original text and its plan. Pure text: an edit tree over the original, where
 * each edit builds its replacement from the original text of its range with the edits nested inside already
 * applied. The type-check loop re-renders from the original as hints and exclusions accumulate.
 */

import { inPlayMembers, ViewKind } from './cardMembers';
import { keptGuardNote, leftReadNote } from './notes';
import type { IFilePlan, ILocalOwner, IMethodPlan, INoteAnchor, IRange, IReadPlan } from './plan';
import { localName } from './plan';

/** A check that makes a member reachable where today's read gives `undefined` on a card without it. */
export type GuardCheck = 'hasCost' | 'canBeExhausted' | 'canBeDamaged';

export interface IReadHint {

    /** Narrowing inserted between the view and the member, such as `.asUnit().asInPlay()`. */
    chain?: string;

    /**
     * Whether {@link chain} asserts what a guard would check (`.asDamageable()`), where today's read gives `undefined`
     * on a card without the member and the rewritten one fails. The report lists each for review.
     */
    asserted?: boolean;

    /** A guard check, written `(v.check() && …)`, where only the truthiness of the read or a comparison matters. */
    guard?: { check: GuardCheck };

    /** The comparison to wrap for the `and` form of `hasCost`, such as `card.cost <= 3`. */
    wrap?: IRange;
}

export interface IRenderOptions {
    readonly hints: ReadonlyMap<number, IReadHint>;

    /** Groups left as they are, `function start|receiver text`, each with the compile error that excluded it. */
    readonly excludedGroups: ReadonlyMap<string, string>;

    /** Single reads left on the live card: a guard that a live access after it needs. */
    readonly excludedReads: ReadonlySet<number>;

    /** For each guard kept on the live card, the live uses it narrows the card for, as the note above it names them. */
    readonly keptUses: ReadonlyMap<number, ReadonlySet<string>>;

    /** Card-valued reads left on the live card because the view could not give their value. */
    readonly cardValuedReverted: ReadonlySet<number>;

    /**
     * Reads on an untyped receiver, which gets the reference's overload of `getCurrentProperties`. A parameter of a
     * callback whose every use is such a read is typed `Card` instead; otherwise the view is narrowed with
     * `.asSameCopy()`, on the local or on the view itself. A card is always the same copy, so neither changes an answer.
     */
    readonly sameCopy: ReadonlySet<number>;

    /** Wrap each rewritten read in `/*@R<id>*\/ … /*@/R<id>*\/`, so type errors can be traced back to it. */
    readonly sentinels: boolean;
}

export interface IExcludedRead {
    readonly read: IReadPlan;
    readonly reason: string;
}

/** Why a read stays on the live card: for the report, and for the note above it, which kept guards have their own of. */
interface IExclusion {
    readonly reason: string;
    readonly note: string | null;
}

export interface IRenderResult {
    readonly text: string;
    readonly rewritten: IReadPlan[];
    readonly excluded: IExcludedRead[];
    readonly locals: number;
    readonly methodsGivenParameter: string[];
}

export interface IEdit {
    readonly start: number;
    readonly end: number;
    readonly build: (renderRange: (start: number, end: number) => string) => string;
}

const GETTER = { [ViewKind.LastKnown]: 'getLastKnownProperties', [ViewKind.Current]: 'getCurrentProperties' };
const PARAMETER = 'cardStates: ICardStateGetter';

/** The markers around each rewritten read in the type-check loop's passes (`IRenderOptions.sentinels`). */
export const SENTINEL = /\/\*@\/?R\d+\*\//g;

/**
 * The new text of a range of the original, with the edits inside it applied and without sentinels: what a note quotes
 * of the code below it. An insertion at either edge of the range belongs outside it.
 */
function renderSlice(original: string, edits: IEdit[], range: IRange, filePath: string): string {
    const inside = edits.filter((edit) => edit.start >= range.start && edit.end <= range.end &&
      !(edit.start === edit.end && (edit.start === range.start || edit.start === range.end)));
    return applyEdits(original, inside, filePath, range).replace(SENTINEL, '');
}

/**
 * Applies a set of properly nested edits to a range of the original text, by default all of it. Of two edits on the
 * same range, the one added later goes outside: a comparison two reads each want wrapped is wrapped twice.
 */
export function applyEdits(original: string, edits: IEdit[], filePath: string, range: IRange = { start: 0, end: original.length }): string {
    const order = new Map(edits.map((edit, index) => [edit, index]));
    const width = (edit: IEdit) => edit.end - edit.start;

    // an insertion at the start of a replaced range goes before it: a note above a statement that starts with a read
    const sorted = [...edits].sort((a, b) => a.start - b.start || Math.sign(width(a)) - Math.sign(width(b)) || width(b) - width(a) ||
      order.get(b) - order.get(a));

    // children of each edit: those inside it (a zero-width edit at an edge belongs outside)
    const contains = (outer: IEdit, inner: IEdit) => {
        if (outer === inner) {
            return false;
        }
        if (inner.start === inner.end) {
            return outer.start < inner.start && inner.start < outer.end;
        }
        if (outer.start === inner.start && outer.end === inner.end) {
            return order.get(outer) > order.get(inner);
        }
        return outer.start <= inner.start && inner.end <= outer.end;
    };

    const renderRange = (start: number, end: number, within: IEdit[]): string => {
        const top = within.filter((edit) => edit.start >= start && edit.end <= end &&
          !within.some((other) => contains(other, edit) && other.start >= start && other.end <= end));
        let text = '';
        let at = start;
        for (const edit of top) {
            if (edit.start < at) {
                throw new Error(`Overlapping edits at offset ${edit.start} of ${filePath}`);
            }
            text += original.slice(at, edit.start);
            const children = within.filter((other) => contains(edit, other));
            text += edit.build((s, e) => renderRange(s, e, children));
            at = edit.end;
        }
        return text + original.slice(at, end);
    };

    return renderRange(range.start, range.end, sorted);
}

/** Which methods can receive `cardStates`, following helper calls up to a setup method. */
export function threadableMethods(methods: ReadonlyMap<string, IMethodPlan>): Map<string, string | null> {
    const result = new Map<string, string | null>();
    const visit = (key: string, stack: Set<string>): string | null => {
        if (result.has(key)) {
            return result.get(key);
        }
        const method = methods.get(key);
        if (!method) {
            return 'it is not in a method of the card class';
        }
        if (method.kind === 'setup') {
            result.set(key, null);
            return null;
        }
        if (method.kind === 'unthreadable') {
            result.set(key, method.unthreadableReason);
            return method.unthreadableReason;
        }
        if (stack.has(key)) {
            return null;
        }
        stack.add(key);
        let reason: string | null = null;
        for (const site of method.callSites) {
            const callerReason = site.inMethodKey === null
                ? `\`${method.name}\` is called outside any method of the card class`
                : visit(site.inMethodKey, stack);
            if (callerReason !== null) {
                reason = `\`${method.name}\` is called from a method that cannot receive \`cardStates\`: ${callerReason}`;
                break;
            }
        }
        stack.delete(key);
        result.set(key, reason);
        return reason;
    };
    for (const key of methods.keys()) {
        visit(key, new Set());
    }
    return result;
}

/**
 * The edits that bring `cardStates` into scope in each method by its key: the parameter, added where it is missing,
 * and for a helper, the argument at each of its calls, whose methods need it in turn. Only for methods
 * {@link threadableMethods} can thread. Returns the edits and the methods given the parameter.
 */
export function cardStatesParameterEdits(methods: ReadonlyMap<string, IMethodPlan>, needing: Iterable<string>): { edits: IEdit[]; given: Set<string> } {
    const edits: IEdit[] = [];
    const given = new Set<string>();
    const addParameterTo = (key: string) => {
        if (given.has(key)) {
            return;
        }
        const method = methods.get(key);
        if (method.hasCardStatesParameter) {
            return;
        }
        given.add(key);
        let text: string;
        if (method.kind === 'setup' && method.parameterCount < 2) {
            text = method.parameterCount === 0
                ? `_registrar: unknown, _abilityHelper: unknown, ${PARAMETER}`
                : `, _abilityHelper: unknown, ${PARAMETER}`;
        } else {
            text = method.parameterCount === 0 ? PARAMETER : `, ${PARAMETER}`;
        }
        edits.push({ start: method.parameterInsertAt, end: method.parameterInsertAt, build: () => text });
        if (method.kind === 'helper') {
            for (const site of method.callSites) {
                edits.push({ start: site.insertAt, end: site.insertAt, build: () => (site.hasArguments ? ', cardStates' : 'cardStates') });
                addParameterTo(site.inMethodKey);
            }
        }
    };
    for (const key of needing) {
        addParameterTo(key);
    }
    return { edits, given };
}

/** The live uses a kept guard narrows the card for, for the report and the note. */
function usesOf(options: IRenderOptions, id: number): string[] {
    return [...(options.keptUses.get(id) ?? [])];
}

function exclusionOf(read: IReadPlan, options: IRenderOptions, threadable: Map<string, string | null>): IExclusion | null {
    if (read.optional === 'elsewhere' || (read.optional === 'self' && !read.localOwner)) {
        return {
            reason: 'optional chaining that the rewrite cannot keep: the getter would be called on a missing card',
            note: 'the rewrite cannot keep its optional chaining'
        };
    }
    if (options.excludedReads.has(read.id)) {
        const uses = usesOf(options, read.id);
        return { reason: `kept on the live card: a guard that narrows it for ${uses.length > 0 ? uses.join(', ') : 'a live access after it'}`, note: null };
    }
    if (read.cardValued && options.cardValuedReverted.has(read.id)) {
        return { reason: 'card-valued: the view cannot give it here', note: null };
    }
    if (options.excludedGroups.has(read.groupKey)) {
        return { reason: `would not compile after the rewrite: ${options.excludedGroups.get(read.groupKey)}`, note: 'the rewrite does not compile here' };
    }
    if (!read.cardStatesInScope && read.methodKey === null) {
        const reason = 'it is outside the card class\'s methods, where `cardStates` cannot be brought into scope';
        return { reason, note: reason };
    }
    if (!read.cardStatesInScope && threadable.get(read.methodKey) !== null) {
        const reason = threadable.get(read.methodKey) ?? 'its method cannot receive `cardStates`';
        return { reason, note: reason };
    }
    return null;
}

/**
 * The reads as they are written: an in-play guard becomes the last-known view's `wasInPlay()` where its group has
 * in-play members read from that view, and stays the current view's presence read where it has none, as when every
 * such read is left on the live card (plan, step 3.2).
 */
function withInPlayGuards(reads: IReadPlan[]): IReadPlan[] {
    const guarded = new Set(reads.filter((read) => !read.inPlayGuard && read.view === ViewKind.LastKnown && inPlayMembers.has(read.viewName))
        .map((read) => read.groupKey));
    return reads.map((read) => (read.inPlayGuard && guarded.has(read.groupKey) ? { ...read, view: ViewKind.LastKnown, viewName: 'wasInPlay' } : read));
}

/**
 * The expression an arrow's body gave, to return from the block that now wraps it, with its whole-line comments one
 * level deeper as the code around them will be. ESLint's fix moves that code but accepts a comment lined up with the
 * line above, where it was. A line after an odd number of backticks is a template literal's text, and stays as it is.
 */
function returnedInBlock(text: string): string {
    return text.replace(/\n([ \t]*)(?=\/\/|\/\*)/g, (line: string, indent: string, offset: number) =>
        ((text.slice(0, offset).split('`').length % 2 === 1) ? `\n${indent}    ` : line));
}

export function renderFile(original: string, plan: IFilePlan, options: IRenderOptions): IRenderResult {
    const threadable = threadableMethods(plan.methods);
    const exclusions = new Map<number, IExclusion>();
    for (const read of plan.reads) {
        const exclusion = exclusionOf(read, options, threadable);
        if (exclusion !== null) {
            exclusions.set(read.id, exclusion);
        }
    }

    // A card-valued read goes through the view only while every read of its value goes through the getter: a
    // reference has no members of its own. Left live, it is a card as before, and the reads of it still work.
    for (let changed = true; changed;) {
        changed = false;
        for (const read of plan.reads) {
            if (read.cardValued && !exclusions.has(read.id) && read.dependents.some((id) => exclusions.has(id))) {
                exclusions.set(read.id, { reason: 'card-valued: a read of its value is left on the live card', note: null });
                changed = true;
            }
        }
    }

    // card-valued members left live are not listed: that is what they were before the codemod read any through the view
    const excluded: IExcludedRead[] = plan.reads.filter((read) => exclusions.has(read.id) && !read.cardValued)
        .map((read) => ({ read, reason: exclusions.get(read.id).reason }));
    const reads = withInPlayGuards(plan.reads.filter((read) => !exclusions.has(read.id)));

    const edits: IEdit[] = [];

    // ----- the `any` parameters typed `Card`, where every use is a rewritten read and one needs the full current view
    const rewrittenReceivers = new Set(reads.map((read) => `${read.receiver.start}:${read.receiver.end}`));
    const typedAsCard = new Set<string>();
    for (const [key, parameter] of plan.untypedParameters) {
        const needsFullView = reads.some((read) => read.untypedParameter === key && options.sameCopy.has(read.id));
        if (needsFullView && plan.cardNameFree && parameter.references.every((use) => rewrittenReceivers.has(`${use.start}:${use.end}`))) {
            typedAsCard.add(key);
            const { name, type } = parameter;
            if (type) {
                edits.push({ start: type.start, end: type.end, build: () => 'Card' });
            } else if (parameter.parenthesized) {
                edits.push({ start: name.end, end: name.end, build: () => ': Card' });
            } else {
                edits.push({ start: name.start, end: name.end, build: (renderRange) => `(${renderRange(name.start, name.end)}: Card)` });
            }
        }
    }
    const sameCopyOf = (read: IReadPlan) => options.sameCopy.has(read.id) && !typedAsCard.has(read.untypedParameter ?? '');

    // ----- locals: one per owner, view and receiver with two or more reads, a guard or a card-valued read
    const groups = new Map<string, IReadPlan[]>();
    for (const read of reads) {
        if (read.localOwner) {
            const key = `${read.localOwner.start}|${read.view}|${read.receiverText}`;
            groups.set(key, [...(groups.get(key) ?? []), read]);
        }
    }
    // A name may be reused by locals in separate functions, but not by one in an enclosing or enclosed function,
    // nor by anything the file already names.
    const generated: { name: string; owner: IRange }[] = [];
    const nests = (a: IRange, b: IRange) => (a.start <= b.start && b.end <= a.end) || (b.start <= a.start && a.end <= b.end);
    const localOf = new Map<number, string>();
    const declarationsByOwner = new Map<string, { owner: ILocalOwner; lines: string[] }>();
    for (const members of groups.values()) {
        const first = members[0];
        const owner = first.localOwner;
        const optional = members.some((member) => member.optional === 'self');

        // A guard narrows a local, which a second call of the getter would not be. A card-valued member read through
        // the view gets one too, so that the getter for its value does not take another getter's call.
        const narrows = members.some((member) => options.hints.get(member.id)?.guard);
        const needsLocal = members.length >= 2 || optional || narrows || members.some((member) => member.cardValued);

        // A receiver that may be missing, and that the function does not dereference on every path, gets a local made
        // only when it is there, and only where it has to: for its `?.` reads, or a guard. The getter at the top of
        // the function would otherwise fail where today's code never reads the card. Its other reads are written
        // inline, where they are.
        const mayBeMissing = (owner.mayBeMissing || optional) && !owner.dereferenced;
        if (!needsLocal || (mayBeMissing && !optional && !narrows)) {
            continue;
        }
        const name = localName(first.view, first.localBase,
            (candidate) => plan.usedNames.has(candidate) || generated.some((other) => other.name === candidate && nests(other.owner, owner)));
        generated.push({ name, owner });
        members.forEach((member) => localOf.set(member.id, name));
        const ownerKey = `${owner.start}`;
        const entry = declarationsByOwner.get(ownerKey) ?? { owner, lines: [] };
        const sameCopy = members.some(sameCopyOf) ? '.asSameCopy()' : '';
        const getterCall = `cardStates.${GETTER[first.view]}(${first.getterArgumentText})${sameCopy}`;
        entry.lines.push(mayBeMissing
            ? `const ${name} = ${first.receiverText} ? ${getterCall} : undefined;`
            : `const ${name} = ${getterCall};`);
        declarationsByOwner.set(ownerKey, entry);
    }

    // ----- each read
    for (const read of reads) {
        const hint = options.hints.get(read.id) ?? {};
        const local = localOf.get(read.id);
        const sameCopy = sameCopyOf(read) ? '.asSameCopy()' : '';
        const view = (renderRange: (s: number, e: number) => string) =>
            local ?? `cardStates.${GETTER[read.view]}(${renderRange(read.getterArgument.start, read.getterArgument.end)})${sameCopy}`;

        // a renamed accessor (`getPower()` → `power`) replaces the whole call; a method keeps its arguments
        const target: IRange = !read.calledOnView && read.call ? read.call : (hint.guard && read.call ? read.call : read.access);
        const sentinel = (text: string) => (options.sentinels ? `/*@R${read.id}*/${text}/*@/R${read.id}*/` : text);

        edits.push({
            start: target.start,
            end: target.end,
            build: (renderRange) => {
                const v = view(renderRange);
                const args = read.calledOnView && read.call && target === read.call ? `(${renderRange(read.callArgs.start, read.callArgs.end)})` : '';

                // `receiver?.member` becomes `local?.member`: the `?.` goes on the first step after the local
                const dot = read.optional === 'self' ? '?.' : '.';
                const steps = `${hint.chain ?? ''}.${read.viewName}${args}`;
                const member = `${v}${dot}${steps.slice(1)}`;
                if (!hint.guard || hint.wrap) {
                    return sentinel(member);
                }
                const check = `${v}${dot}${hint.guard.check}()`;
                return sentinel(`(${check} && ${member})`);
            }
        });

        if (hint.guard && hint.wrap) {
            const guard = hint.guard;
            edits.push({
                start: hint.wrap.start,
                end: hint.wrap.end,
                build: (renderRange) => `(${view(renderRange)}${read.optional === 'self' ? '?.' : '.'}${guard.check}() && ${renderRange(hint.wrap.start, hint.wrap.end)})`
            });
        }
    }

    // ----- local declarations at the top of each owner's body
    for (const { owner, lines } of declarationsByOwner.values()) {
        const declarations = lines.join('\n');
        if (owner.bodyIsBlock) {
            edits.push({ start: owner.body.start + 1, end: owner.body.start + 1, build: () => `\n${declarations}` });
        } else {
            edits.push({
                start: owner.arrowEnd ?? owner.body.start,
                end: owner.body.end,
                build: (renderRange) => `${owner.arrowEnd !== null ? ' ' : ''}{\n${declarations}\nreturn ${returnedInBlock(renderRange(owner.returned.start, owner.returned.end))};\n}`
            });
        }
    }

    // ----- `cardStates` into scope
    const needing = new Set(reads.filter((read) => !read.cardStatesInScope).map((read) => read.methodKey));
    const { edits: parameterEdits, given: givenParameter } = cardStatesParameterEdits(plan.methods, needing);
    edits.push(...parameterEdits);

    const imports: string[] = [];
    if (typedAsCard.size > 0 && !plan.hasCardImport) {
        imports.push(`import type { Card } from '${plan.cardModule}';`);
    }
    if (givenParameter.size > 0 && !plan.hasCardStateGetterImport) {
        imports.push(`import type { ICardStateGetter } from '${plan.cardStateGetterModule}';`);
    }
    if (imports.length > 0) {
        edits.push({
            start: plan.importInsertAt,
            end: plan.importInsertAt,
            build: () => (plan.importInsertAt === 0 ? `${imports.join('\n')}\n` : `\n${imports.join('\n')}`)
        });
    }

    // ----- a note above each read left on the live card, one per statement or property, unless one is there already:
    // for the guards kept there, which live uses they narrow the card for; for the rest, why each stays. Each quotes
    // the read as the code below it has it, once the reads around it are rewritten.
    const guardNotes = new Map<number, { anchor: INoteAnchor; checks: string[]; uses: Set<string> }>();
    const leftNotes = new Map<number, { anchor: INoteAnchor; reads: { read: string; why: string }[] }>();
    for (const { read } of excluded) {
        const anchor = read.noteAnchor;
        const why = exclusions.get(read.id).note;
        const kept = options.excludedReads.has(read.id);
        if (!anchor || (!kept && why === null)) {
            continue;
        }
        const receiver = renderSlice(original, edits, read.receiver, plan.path);
        const quoted = kept ? `${receiver}.${read.member}()` : `${receiver}${read.optional === 'self' ? '?.' : '.'}${read.member}${read.call ? '()' : ''}`;
        if (anchor.notes.some((note) => note.includes(`\`${quoted}\``))) {
            continue;
        }
        if (kept) {
            const note = guardNotes.get(anchor.at) ?? { anchor, checks: [], uses: new Set<string>() };
            if (!note.checks.includes(quoted)) {
                note.checks.push(quoted);
            }
            usesOf(options, read.id).forEach((use) => note.uses.add(use));
            guardNotes.set(anchor.at, note);
        } else {
            const note = leftNotes.get(anchor.at) ?? { anchor, reads: [] };
            note.reads.push({ read: quoted, why });
            leftNotes.set(anchor.at, note);
        }
    }

    // of two notes on one statement, the one added later goes first: the kept guards' above the other reads'
    const noteAt = (anchor: INoteAnchor, lines: string[]) => {
        const text = lines.map((line) => `${line}\n${anchor.indent}`).join('');
        edits.push({ start: anchor.at, end: anchor.at, build: () => text });
    };
    leftNotes.forEach(({ anchor, reads: left }) => noteAt(anchor, leftReadNote(left)));
    guardNotes.forEach(({ anchor, checks, uses }) => noteAt(anchor, keptGuardNote(checks, [...uses])));

    return {
        text: applyEdits(original, edits, plan.path),
        rewritten: reads,
        excluded,
        locals: localOf.size,
        methodsGivenParameter: [...givenParameter].map((key) => plan.methods.get(key).name)
    };
}


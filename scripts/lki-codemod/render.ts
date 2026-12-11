/**
 * Renders a file's new text from its original text and its plan. Pure text: an edit tree over the original, where
 * each edit builds its replacement from the original text of its range with the edits nested inside already
 * applied. The type-check loop re-renders from the original as hints and exclusions accumulate.
 */

import { ViewKind } from './cardMembers';
import { keptGuardNote } from './notes';
import type { IFilePlan, ILocalOwner, IMethodPlan, INoteAnchor, IRange, IReadPlan } from './plan';
import { localName } from './plan';

/** A check that makes a member reachable where today's read gives `undefined` on a card without it. */
export type GuardCheck = 'hasCost' | 'canBeExhausted' | 'canBeDamaged';

export interface IReadHint {

    /** Narrowing inserted between the view and the member, such as `.asUnit().asInPlay()`. */
    chain?: string;

    /**
     * A guard check, written `(v.check() && …)` where only the truthiness or a comparison matters, and
     * `(v.check() ? … : undefined)` everywhere else, so the result is today's `undefined` on a card without it.
     */
    guard?: { check: GuardCheck; form: 'and' | 'conditional' };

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
     * Reads whose view is narrowed with `.asSameCopy()`, on the local or on the view itself: an untyped receiver gets
     * the reference's overload, and a card is always the same copy.
     */
    readonly sameCopy: ReadonlySet<number>;

    /** Wrap each rewritten read in `/*@R<id>*\/ … /*@/R<id>*\/`, so type errors can be traced back to it. */
    readonly sentinels: boolean;
}

export interface IExcludedRead {
    readonly read: IReadPlan;
    readonly reason: string;
}

export interface IRenderResult {
    readonly text: string;
    readonly rewritten: IReadPlan[];
    readonly excluded: IExcludedRead[];
    readonly locals: number;
    readonly methodsGivenParameter: string[];
}

interface IEdit {
    readonly start: number;
    readonly end: number;
    readonly build: (renderRange: (start: number, end: number) => string) => string;
}

const GETTER = { [ViewKind.LastKnown]: 'getLastKnownProperties', [ViewKind.Current]: 'getCurrentProperties' };
const PARAMETER = 'cardStates: ICardStateGetter';

/**
 * Applies a set of properly nested edits to a range of the original text. Of two edits on the same range, the one
 * added later goes outside: a comparison two reads each want wrapped is wrapped twice.
 */
function applyEdits(original: string, edits: IEdit[], filePath: string): string {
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

    return renderRange(0, original.length, sorted);
}

/** Which methods can receive `cardStates`, following helper calls up to a setup method. */
function threadableMethods(methods: ReadonlyMap<string, IMethodPlan>): Map<string, string | null> {
    const result = new Map<string, string | null>();
    const visit = (key: string, stack: Set<string>): string | null => {
        if (result.has(key)) {
            return result.get(key);
        }
        const method = methods.get(key);
        if (!method) {
            return 'not a method of the card class';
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

/** The live uses a kept guard narrows the card for, for the report and the note. */
function usesOf(options: IRenderOptions, id: number): string[] {
    return [...(options.keptUses.get(id) ?? [])];
}

function exclusionOf(read: IReadPlan, options: IRenderOptions, threadable: Map<string, string | null>): string | null {
    if (read.optional === 'elsewhere' || (read.optional === 'self' && !read.localOwner)) {
        return 'optional chaining that the rewrite cannot keep: the getter would be called on a missing card';
    }
    if (options.excludedReads.has(read.id)) {
        const uses = usesOf(options, read.id);
        return `kept on the live card: a guard that narrows it for ${uses.length > 0 ? uses.join(', ') : 'a live access after it'}`;
    }
    if (read.cardValued && options.cardValuedReverted.has(read.id)) {
        return 'card-valued: the view cannot give it here';
    }
    if (options.excludedGroups.has(read.groupKey)) {
        return `would not compile after the rewrite: ${options.excludedGroups.get(read.groupKey)}`;
    }
    if (!read.cardStatesInScope && read.methodKey === null) {
        return 'outside any method of the card class, where `cardStates` cannot be brought into scope';
    }
    if (!read.cardStatesInScope && threadable.get(read.methodKey) !== null) {
        return threadable.get(read.methodKey) ?? 'cannot receive `cardStates`';
    }
    return null;
}

export function renderFile(original: string, plan: IFilePlan, options: IRenderOptions): IRenderResult {
    const threadable = threadableMethods(plan.methods);
    const reasons = new Map<number, string>();
    for (const read of plan.reads) {
        const reason = exclusionOf(read, options, threadable);
        if (reason !== null) {
            reasons.set(read.id, reason);
        }
    }

    // A card-valued read goes through the view only while every read of its value goes through the getter: a
    // reference has no members of its own. Left live, it is a card as before, and the reads of it still work.
    for (let changed = true; changed;) {
        changed = false;
        for (const read of plan.reads) {
            if (read.cardValued && !reasons.has(read.id) && read.dependents.some((id) => reasons.has(id))) {
                reasons.set(read.id, 'card-valued: a read of its value is left on the live card');
                changed = true;
            }
        }
    }

    // card-valued members left live are not listed: that is what they were before the codemod read any through the view
    const excluded: IExcludedRead[] = plan.reads.filter((read) => reasons.has(read.id) && !read.cardValued)
        .map((read) => ({ read, reason: reasons.get(read.id) }));
    const reads = plan.reads.filter((read) => !reasons.has(read.id));

    const edits: IEdit[] = [];

    // ----- a note above each guard kept on the live card, one per statement or property
    const notes = new Map<number, { anchor: INoteAnchor; checks: string[]; uses: Set<string> }>();
    for (const { read } of excluded) {
        const anchor = read.noteAnchor;
        if (!options.excludedReads.has(read.id) || !anchor || anchor.noted) {
            continue;
        }
        const note = notes.get(anchor.at) ?? { anchor, checks: [], uses: new Set<string>() };
        const check = `${read.receiverText}.${read.member}()`;
        if (!note.checks.includes(check)) {
            note.checks.push(check);
        }
        usesOf(options, read.id).forEach((use) => note.uses.add(use));
        notes.set(anchor.at, note);
    }
    for (const { anchor, checks, uses } of notes.values()) {
        const text = keptGuardNote(checks, [...uses]).map((line) => `${line}\n${anchor.indent}`)
            .join('');
        edits.push({ start: anchor.at, end: anchor.at, build: () => text });
    }

    // ----- locals: one per owner, view and receiver with two or more reads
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
        const optional = members.some((member) => member.optional === 'self');
        const needsLocal = members.length >= 2 || optional || members.some((member) => options.hints.get(member.id)?.guard);
        if (!needsLocal) {
            continue;
        }
        const name = localName(first.view, first.localBase,
            (candidate) => plan.usedNames.has(candidate) || generated.some((other) => other.name === candidate && nests(other.owner, first.localOwner)));
        generated.push({ name, owner: first.localOwner });
        members.forEach((member) => localOf.set(member.id, name));
        const ownerKey = `${first.localOwner.start}`;
        const entry = declarationsByOwner.get(ownerKey) ?? { owner: first.localOwner, lines: [] };
        const sameCopy = members.some((member) => options.sameCopy.has(member.id)) ? '.asSameCopy()' : '';
        const getterCall = `cardStates.${GETTER[first.view]}(${first.receiverText})${sameCopy}`;
        entry.lines.push(first.localOwner.mayBeMissing || optional
            ? `const ${name} = ${first.receiverText} ? ${getterCall} : undefined;`
            : `const ${name} = ${getterCall};`);
        declarationsByOwner.set(ownerKey, entry);
    }

    // ----- each read
    for (const read of reads) {
        const hint = options.hints.get(read.id) ?? {};
        const local = localOf.get(read.id);
        const sameCopy = options.sameCopy.has(read.id) ? '.asSameCopy()' : '';
        const view = (renderRange: (s: number, e: number) => string) =>
            local ?? `cardStates.${GETTER[read.view]}(${renderRange(read.receiver.start, read.receiver.end)})${sameCopy}`;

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
                return sentinel(hint.guard.form === 'and' ? `(${check} && ${member})` : `(${check} ? ${member} : undefined)`);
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
                build: (renderRange) => `${owner.arrowEnd !== null ? ' ' : ''}{\n${declarations}\nreturn ${renderRange(owner.returned.start, owner.returned.end)};\n}`
            });
        }
    }

    // ----- `cardStates` into scope
    const needing = new Set(reads.filter((read) => !read.cardStatesInScope).map((read) => read.methodKey));
    const givenParameter = new Set<string>();
    const addParameterTo = (key: string) => {
        if (givenParameter.has(key)) {
            return;
        }
        const method = plan.methods.get(key);
        if (method.hasCardStatesParameter) {
            return;
        }
        givenParameter.add(key);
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
    needing.forEach((key) => addParameterTo(key));

    const usesGetterType = givenParameter.size > 0;
    if (usesGetterType && !plan.hasCardStateGetterImport) {
        const line = `import type { ICardStateGetter } from '${plan.cardStateGetterModule}';`;
        edits.push({
            start: plan.importInsertAt,
            end: plan.importInsertAt,
            build: () => (plan.importInsertAt === 0 ? `${line}\n` : `\n${line}`)
        });
    }

    return {
        text: applyEdits(original, edits, plan.path),
        rewritten: reads,
        excluded,
        locals: localOf.size,
        methodsGivenParameter: [...givenParameter].map((key) => plan.methods.get(key).name)
    };
}


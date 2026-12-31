/**
 * Renders a file's new text from its original text and its plan. Pure text: an edit tree over the original, where
 * each edit builds its replacement from the original text of its range with the edits nested inside already
 * applied. The type-check loop re-renders from the original as hints and exclusions accumulate.
 */

import type { ReceiverKind } from './analysis';
import { LegacyLkiMember } from './analysis';
import { abilityQuestions, inPlayMembers, MissingMemberFinal, missingMemberFinals, viewGetters, ViewKind } from './cardMembers';
import type { GuardCheck, IGetterRead } from './narrowing';
import { getterRead, viewRead } from './narrowing';
import type { FinalForm, INote, NoteEntry } from './notes';
import { CardValuedUse, codeForm, finalCode, FinalFormUnknown, isNotedIn, NoteKind, notesFor, onOneLine } from './notes';
import type { ICardValuedAccess, ICardValuedReadPlan, IFilePlan, IFinalView, IInPlayIdUse, ILiveReadPlan, ILocalOwner, IMethodPlan, INoteAnchor, IRange,
    IReadPlan } from './plan';
import { localName } from './plan';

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

    /** Wrap each rewritten read in `/*@R<id>*\/ … /*@/R<id>*\/`, so type errors can be traced back to it. */
    readonly sentinels: boolean;
}

export interface IExcludedRead {
    readonly read: IReadPlan;
    readonly reason: string;
}

/** Why a read stays on the live card, as its note's final form needs to know it. */
enum ExclusionKind {

    /** Optional chaining the rewrite cannot keep: the final form tests what the `?.` tests first. */
    OptionalChaining = 'optional chaining',

    /** A rewrite that does not compile: the final form is the rewrite, which a hand fix completes. */
    DoesNotCompile = 'does not compile',

    /** A method `cardStates` cannot reach: no decision gives it the getter, so the final form is not known yet. */
    OutOfReach = 'out of reach',

    /** A guard kept on the live card to narrow it for a live use after it. */
    KeptGuard = 'kept guard',

    /** A card-valued member whose value a read left on the live card reads, which that read's note quotes. */
    CardValuedLive = 'card-valued, read on the live card'
}

/**
 * Why a read stays on the live card: for the report, and for the note above it, which kept guards have their own of,
 * and of what kind, for its final form.
 */
interface IExclusion {
    readonly kind: ExclusionKind;
    readonly reason: string;
    readonly note: string | null;
}

/** A note the render writes, and the statement or property it goes above, at its offset in the original text. */
export interface IWrittenNote extends INote {
    readonly at: number;
}

/** A read a written note quotes, with its member (`canAttach()` where it is called), for the report's counts. */
export interface INotedRead {
    readonly kind: NoteKind;
    readonly member: string;
    readonly read: string;
}

export interface IRenderResult {
    readonly text: string;
    readonly rewritten: IReadPlan[];
    readonly excluded: IExcludedRead[];
    readonly locals: number;
    readonly methodsGivenParameter: string[];
    readonly notes: IWrittenNote[];
    readonly notedReads: INotedRead[];
}

export interface IEdit {
    readonly start: number;
    readonly end: number;
    readonly build: (renderRange: (start: number, end: number) => string) => string;
}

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
 * The edits that take the comments inside a range out of its text, each with the spaces and tabs before it, or, right
 * after an opening bracket (`(`, `[`, `{`, `${`), with those after it: what a note quotes of the code below it leaves
 * them out. The line breaks stay, which the quote puts on one line.
 */
function commentRemovals(original: string, comments: readonly IRange[], range: IRange): IEdit[] {
    const removed: IRange[] = [];
    const isSpace = (at: number) => original[at] === ' ' || original[at] === '\t';
    for (const comment of comments.filter((each) => range.start <= each.start && each.end <= range.end)) {
        let start = comment.start;
        while (start > range.start && isSpace(start - 1)) {
            start--;
        }
        const previous = removed[removed.length - 1];
        const merged = previous !== undefined && start <= previous.end;
        if (merged) {
            start = previous.start;
        }
        let end = comment.end;
        while (start > range.start && '([{'.includes(original[start - 1]) && end < range.end && isSpace(end)) {
            end++;
        }
        if (merged) {
            removed[removed.length - 1] = { start, end };
        } else {
            removed.push({ start, end });
        }
    }
    return removed.map(({ start, end }) => ({ start, end, build: () => '' }));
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
            kind: ExclusionKind.OptionalChaining,
            reason: 'optional chaining that the rewrite cannot keep: the getter would be called on a missing card',
            note: 'the rewrite cannot keep its optional chaining'
        };
    }
    if (options.excludedReads.has(read.id)) {
        const uses = usesOf(options, read.id);
        return {
            kind: ExclusionKind.KeptGuard,
            reason: `kept on the live card: a guard that narrows it for ${uses.length > 0 ? uses.join(', ') : 'a live access after it'}`,
            note: null
        };
    }
    if (read.cardValued && options.cardValuedReverted.has(read.id)) {
        return { kind: ExclusionKind.DoesNotCompile, reason: 'card-valued: the view cannot give it here', note: 'the rewrite does not compile here' };
    }
    if (options.excludedGroups.has(read.groupKey)) {
        return {
            kind: ExclusionKind.DoesNotCompile,
            reason: `would not compile after the rewrite: ${options.excludedGroups.get(read.groupKey)}`,
            note: 'the rewrite does not compile here'
        };
    }
    if (!read.cardStatesInScope && read.methodKey === null) {
        const reason = 'it is outside the card class\'s methods, where `cardStates` cannot be brought into scope';
        return { kind: ExclusionKind.OutOfReach, reason, note: reason };
    }
    if (!read.cardStatesInScope && threadable.get(read.methodKey) !== null) {
        const reason = threadable.get(read.methodKey) ?? 'its method cannot receive `cardStates`';
        return { kind: ExclusionKind.OutOfReach, reason, note: reason };
    }
    return null;
}

/** The kind of card each field of the legacy last-known information is a member of, where that decides its narrowing. */
const LEGACY_FIELD_KINDS: ReadonlyMap<string, ReceiverKind> = new Map(['power', 'hp', 'damage', 'exhausted', 'upgrades']
    .map((field): [string, ReceiverKind] => [field, 'unit']));

/**
 * The final form of a member of `Card` the views do not have, by what D-40 gives card code in its place
 * (`missingMemberFinals`): a member of the views, the reference itself, or a question on the current view. Not known
 * yet for any other, a raw printed field among them. `receiver` is the card as the final form hands it to the getter
 * ({@link IFinalFormWriter.card}), `args` code as it writes it, and `form` gives the final form of a read in code, with
 * the test it needs first ({@link IFinalFormWriter.form}). `onView` where the card is a current view card code holds
 * ({@link IFinalFormWriter.isView}), which the final form reads directly.
 */
export function missingMemberForm(member: string, receiver: string, args: string | null, form: (code: string) => FinalForm, onView = false): FinalForm {
    // where the receiver is a current view card code holds (`onView`), the view is read directly
    const read = (view: ViewKind, viewMember: string, viewArgs?: string) =>
        (onView ? viewRead : getterRead)({ view, argument: receiver, member: viewMember, receiverKind: 'card', args: viewArgs });
    switch (missingMemberFinals.get(member)) {
        case MissingMemberFinal.ViewMember:
            return form(read(ViewKind.LastKnown, member));
        case MissingMemberFinal.Reference:
            return { form: onView ? `\`${receiver}.ref\`, the view's reference, used as the key` : `\`${receiver}\` itself, a reference used as the key` };
        case MissingMemberFinal.AbilityQuestion:
            return form(read(ViewKind.Current, abilityQuestions.get(member) ?? 'has…Ability', ''));
        case MissingMemberFinal.ReferenceQuestion:
            return form(read(ViewKind.Current, member, args ?? ''));
        default:
            return { unknown: FinalFormUnknown.MemberOrGetterCall };
    }
}

/**
 * The final form of a read of the legacy last-known information: the getter's read of the card it is about, the
 * event's card or, roughly, the attack's attacker (which reference the attacker is bound to is not settled). `holder`
 * is code as the final form writes it, and `form` gives the final form of a read in code, with the test it needs first
 * ({@link IFinalFormWriter.form}). Not known yet for the defenders' struct, which is to be deleted, nor for one only
 * its type holds (`null`).
 */
function legacyForm(legacy: { readonly holder: string; readonly member: LegacyLkiMember; readonly field: string | null } | null,
    form: (code: string) => FinalForm): FinalForm {
    if (legacy === null) {
        return { unknown: FinalFormUnknown.TypeHeld };
    }
    if (legacy.member === LegacyLkiMember.Defenders) {
        return { unknown: FinalFormUnknown.Defenders };
    }
    const card = legacy.member === LegacyLkiMember.Attacker ? `${legacy.holder}.attack.attacker` : `${legacy.holder}.card`;
    if (legacy.field === 'card') {
        return form(card);
    }
    if (legacy.field === null) {
        return form(`cardStates.getLastKnownProperties(${card})`);
    }
    return form(getterRead({ view: ViewKind.LastKnown, argument: card, member: legacy.field, receiverKind: LEGACY_FIELD_KINDS.get(legacy.field) ?? 'card' }));
}

/**
 * The final form of an in-play id: the comparison of references D-40's flip leaves in place of the comparison of ids
 * (register §E), which is the card comparison beside it (`partner`) or the two cards whose ids it compares (`cards`).
 * Otherwise it says that the comparison, or the read, goes. `quote` gives a range's code as the final form writes it,
 * and `read` is the read as the note quotes it.
 */
export function inPlayIdForm(use: IInPlayIdUse, quote: (range: IRange) => string, read: string): FinalForm {
    if (use.partner) {
        return codeForm(quote(use.partner));
    }
    if (use.cards) {
        return codeForm(`${quote(use.cards.left)} ${use.cards.operator} ${quote(use.cards.right)}`);
    }
    return { form: `\`${use.comparison ? quote(use.comparison) : read}\` goes, and the cards compare as references` };
}

/**
 * Code as a final form quotes it: the new text of a range, with the edits inside it applied, on one line, and with the
 * arguments of each call handed a function as `…` (`context.events.find(…).card`).
 */
function shortenedQuote(original: string, edits: IEdit[], callbackArguments: readonly IRange[], range: IRange, filePath: string): string {
    const elisions = callbackArguments.map((args): IEdit => ({ start: args.start, end: args.end, build: () => '…' }));
    return onOneLine(renderSlice(original, [...edits, ...elisions], range, filePath));
}

const rangeKey = (range: IRange) => `${range.start}:${range.end}`;

/** An upgrade's card-valued members, the card it is attached to: whether one is there is whether the upgrade is attached. */
const ATTACHED_TO: ReadonlySet<string> = new Set(['parentCard', 'parentUnit']);

/** A read through the getter in a final form, of code in the original text ({@link IFinalFormWriter.read}). */
export interface IFinalRead {
    readonly view: ViewKind;

    /** The card, without the casts and parentheses around it. */
    readonly receiver: IRange;

    /** The member, by its name on `Card` (`getPower`). */
    readonly member: string;

    /** What the original code's type says the card is, which decides the narrowing. */
    readonly receiverKind: ReceiverKind;

    /** The text between the call's parentheses, where the member is called. */
    readonly args: IRange | null;
}

/** How a note's final form writes the code of a file ({@link finalFormWriter}). */
export interface IFinalFormWriter {

    /** Code with the arguments of each call handed a function as `…`, on one line ({@link shortenedQuote}). */
    readonly shortened: (range: IRange) => string;

    /** Code as a final form writes it (`finalCode` in `notes.ts`). */
    readonly code: (range: IRange) => string;

    /**
     * A card as a final form hands it to the getter, or tests that it is there: its code ({@link code}), where it is a
     * card-valued member read on a card, or one of the cards picked out of such a member, read off that card's
     * last-known view, and so in turn for that card. Once D-40 is done the card is a reference, which has no such
     * member: `context.source.parentCard` is `cardStates.getLastKnownProperties(context.source).asUpgrade().asInPlay().parentCard`.
     */
    readonly card: (range: IRange) => string;

    /**
     * Whether a card is one card code holds as its current view once D-40 is done (`IFinalView` in `plan.ts`): a
     * candidate, or a card a zone query gives. A final form reads it directly, under the name the switches give it.
     */
    readonly isView: (range: IRange) => boolean;

    /**
     * A read of a card ({@link card}): through the getter (`getterRead`), or directly where the card is a current view
     * card code holds ({@link isView}; `viewRead`), with `parentCard.controller` read as the upgrade's
     * `parentCardController`.
     */
    readonly read: (read: IFinalRead) => string;

    /**
     * A final form in code, with the test it needs first where the read has optional chaining, of what its last `?.`
     * tests: of an upgrade's `parentCard` or `parentUnit`, the guard the codemod writes for an upgrade, which asks
     * whether it is attached now (the ruling on Darth Maul's Lightsaber, 2025-09-29), before the code; of a current
     * view card code holds, read directly, none, since the `?.` stays on the view; of anything else, a clause after it.
     */
    readonly form: (code: string, test: IRange | null) => FinalForm;
}

/**
 * How a note's final form writes the code of a file, from its original text: the edits that make a range of it read
 * as the code below the note has it (`editsFor`: the rewrite's, and those that take its comments out), the argument
 * lists of its calls handed a function, the card-valued members read on cards that the code below still reads on
 * the card (`accesses`), which a card the final form hands to the getter is read off the card's view through, and the
 * cards card code will hold as current views (`views`), which it reads directly, under the names the switches give them.
 */
export function finalFormWriter(original: string, editsFor: (range: IRange) => IEdit[], callbackArguments: readonly IRange[],
    accesses: readonly ICardValuedAccess[], views: readonly IFinalView[], filePath: string): IFinalFormWriter {
    // each access by the card it gives: its value, or a card picked out of it
    const accessAt = new Map<string, ICardValuedAccess>();
    for (const access of accesses) {
        accessAt.set(rangeKey(access.access), access);
        if (access.picked) {
            accessAt.set(rangeKey(access.picked), access);
        }
    }

    // the current views, by where they are, and the edits that give them the switches' names (`cardCurrent`)
    const viewAt = new Set(views.map((view) => rangeKey(view.view)));
    const isView = (range: IRange) => viewAt.has(rangeKey(range));
    const renames = views.flatMap(({ view, name }): IEdit[] => (name === null ? [] : [{ start: view.start, end: view.end, build: () => name }]));
    const withRenames = (range: IRange) => [...renames, ...editsFor(range)];

    // a read of a member of a card: directly where the card is a current view, otherwise through the getter
    const readOf = (read: IGetterRead, cardRange: IRange) => (isView(cardRange) ? viewRead(read) : getterRead(read));

    // the edits that read a card that is a card-valued member off its card's view, and so on down to a card that is not
    const throughViews = (range: IRange): IEdit[] => {
        const access = accessAt.get(rangeKey(range));
        return access ? [{
            start: access.access.start,
            end: access.access.end,
            build: (renderRange) => readOf({ view: ViewKind.LastKnown, argument: renderRange(access.card.start, access.card.end), member: access.member,
                receiverKind: access.cardKind }, access.card)
        }, ...throughViews(access.card)] : [];
    };
    const shortened = (range: IRange) => shortenedQuote(original, withRenames(range), callbackArguments, range, filePath);
    const code = (range: IRange) => finalCode(shortened(range));
    const card = (range: IRange) => finalCode(shortenedQuote(original, [...withRenames(range), ...throughViews(range)], callbackArguments, range, filePath));
    return {
        shortened,
        code,
        card,
        isView,
        read: ({ view, receiver, member, receiverKind, args }) => {
            const parent = accessAt.get(rangeKey(receiver));
            if (member === 'controller' && parent?.member === 'parentCard') {
                return readOf({ view: ViewKind.LastKnown, argument: card(parent.card), member: 'parentCardController', receiverKind: parent.cardKind }, parent.card);
            }
            return readOf({ view, argument: card(receiver), member, receiverKind, args: args ? code(args) : null }, receiver);
        },
        form: (text, test) => {
            const attached = test ? accessAt.get(rangeKey(test)) : undefined;
            if (attached && ATTACHED_TO.has(attached.member)) {
                const guard = readOf({ view: ViewKind.Current, argument: card(attached.card), member: 'isAttached', receiverKind: attached.cardKind }, attached.card);
                return codeForm(`${guard} && ${text}`);
            }

            // a current view read directly keeps the `?.` after it, which needs no test
            const tested = test && isView(test) ? code(test) : null;
            if (tested !== null && text.startsWith(`${tested}.`)) {
                return codeForm(`${tested}?${text.slice(tested.length)}`);
            }
            return codeForm(text, test ? card(test) : null);
        }
    };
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
                exclusions.set(read.id, { kind: ExclusionKind.CardValuedLive, reason: 'card-valued: a read of its value is left on the live card', note: null });
                changed = true;
            }
        }
    }

    // card-valued members left live are not listed: that is what they were before the codemod read any through the view
    const excluded: IExcludedRead[] = plan.reads.filter((read) => exclusions.has(read.id) && !read.cardValued)
        .map((read) => ({ read, reason: exclusions.get(read.id).reason }));
    const reads = withInPlayGuards(plan.reads.filter((read) => !exclusions.has(read.id)));

    const edits: IEdit[] = [];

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
        const getterCall = `cardStates.${viewGetters[first.view]}(${first.getterArgumentText})`;
        entry.lines.push(mayBeMissing
            ? `const ${name} = ${first.receiverText} ? ${getterCall} : undefined;`
            : `const ${name} = ${getterCall};`);
        declarationsByOwner.set(ownerKey, entry);
    }

    // ----- each read
    for (const read of reads) {
        const hint = options.hints.get(read.id) ?? {};
        const local = localOf.get(read.id);
        const view = (renderRange: (s: number, e: number) => string) =>
            local ?? `cardStates.${viewGetters[read.view]}(${renderRange(read.getterArgument.start, read.getterArgument.end)})`;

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

    // ----- notes above the reads left on the live card, one set per statement or property, in the order of their
    // kinds (notes.ts), unless the read is noted there already: for the guards kept there, which live uses they narrow
    // the card for; for every other read, why it stays and what changes that; and for each, its final form, roughly
    // what the code reads once D-40 is done. Each quotes the read as the code below it has it, once the reads around
    // it are rewritten, without its comments: a note a rerun finds inside it would change the quote, and with it the
    // note.
    const quote = (range: IRange) => onOneLine(renderSlice(original, [...edits, ...commentRemovals(original, plan.comments, range)], range, plan.path));

    // What a final form quotes (`finalFormWriter`): the code as a note quotes it, with the arguments of a call handed a
    // function as `…` (`context.events.find(…).card`), and as the final form writes code (`finalCode`): with its
    // optional chaining as member access, where the final form tests what the `?.` tests first, a member of a card's
    // zone as the views have it, a card card code will hold as its current view under the name the switches give it,
    // read directly, and, in a card it hands to the getter or tests, a card-valued member read on a card, which the
    // code below still reads on the card, read off the card's view. A card-valued member read through the view is
    // written as the code below has it. None of it changes a note's other lines, whose quotes a rerun matches.
    const throughView = new Set(reads.filter((read) => read.cardValued).map((read) => rangeKey(read.access)));
    const finalForms = finalFormWriter(original, (range) => [...edits, ...commentRemovals(original, plan.comments, range)], plan.callbackArguments,
        plan.cardValuedAccesses.filter((access) => !throughView.has(rangeKey(access.access))), plan.finalViews, plan.path);

    // a read through the getter, as the rewrite would write it on a view nothing narrows
    const getterForm = (read: IReadPlan) => finalForms.form(finalForms.read({
        view: read.view,
        receiver: read.finalArgument,
        member: read.member,
        receiverKind: read.receiverKind,
        args: read.callArgs
    }), read.optionalTest);
    const liveFinalForm = (live: Exclude<ILiveReadPlan, ICardValuedReadPlan>, read: string): FinalForm => {
        const form = (code: string) => finalForms.form(code, live.optionalTest);
        switch (live.kind) {
            case NoteKind.MissingMember:
                return missingMemberForm(live.member, finalForms.card(live.finalArgument), live.callArgs ? finalForms.code(live.callArgs) : null, form,
                    finalForms.isView(live.finalArgument));
            case NoteKind.LegacyLki:
                return legacyForm(live.legacy ? { ...live.legacy, holder: finalForms.code(live.legacy.holder) } : null, form);
            default:
                return inPlayIdForm(live.use, finalForms.shortened, read);
        }
    };

    const entriesAt = new Map<number, { anchor: INoteAnchor; entries: { entry: NoteEntry; member: string }[] }>();
    const note = (anchor: INoteAnchor | null, entry: NoteEntry, member: string) => {
        if (!anchor || anchor.notes.some((existing) => isNotedIn(existing, entry.read))) {
            return;
        }
        const at = entriesAt.get(anchor.at) ?? { anchor, entries: [] };
        at.entries.push({ entry, member });
        entriesAt.set(anchor.at, at);
    };

    // A read whose value another read reads is quoted by that read's note, if it has one, or goes to the getter: a
    // card-valued member left live because a read of its value is, or whose value is the getter's argument.
    for (const read of plan.reads) {
        const exclusion = exclusions.get(read.id);
        const kept = options.excludedReads.has(read.id);
        if (!exclusion || (!kept && exclusion.note === null) || (read.cardValued && read.dependents.length > 0)) {
            continue;
        }
        const receiver = quote(read.receiver);
        const final: FinalForm = exclusion.kind === ExclusionKind.OutOfReach ? { unknown: FinalFormUnknown.OutOfReach } : getterForm(read);
        note(read.noteAnchor, kept
            ? { kind: NoteKind.KeptGuard, read: `${receiver}.${read.member}()`, uses: usesOf(options, read.id), final }
            : { kind: NoteKind.LeftRead, read: `${receiver}${read.optional === 'self' ? '?.' : '.'}${read.member}${read.call ? '()' : ''}`, why: exclusion.note, final },
        `${read.member}${read.call ? '()' : ''}`);
    }

    // A card-valued member used as a card names, in the note of its group's first such read, the card-valued members read
    // on the same card in the same function whose values go through the getter, which stay live with it: on that read's
    // line, which the group's reads above the same statement or property and used the same way share. One whose value a
    // rewritten read reads is among them, as the getter's argument now.
    const readValues = new Set([...plan.reads, ...plan.liveReads].map((other) => rangeKey(other.receiver)));
    const throughGetter = new Set(reads.map((other) => rangeKey(other.receiver)));
    const cardValued = plan.liveReads.filter((live): live is ICardValuedReadPlan => live.kind === NoteKind.CardValued);
    const companionsByGroup = new Map<string, number>();
    for (const live of cardValued.filter((other) => throughGetter.has(rangeKey(other.value)))) {
        companionsByGroup.set(live.groupKey, (companionsByGroup.get(live.groupKey) ?? 0) + 1);
    }
    const firstOfGroup = new Map<string, ICardValuedReadPlan>();
    for (const live of cardValued) {
        if (live.use === CardValuedUse.Getter || readValues.has(rangeKey(live.value))) {
            continue;
        }
        const first = firstOfGroup.get(live.groupKey) ?? live;
        firstOfGroup.set(live.groupKey, first);
        const companions = live.companions + (companionsByGroup.get(live.groupKey) ?? 0);
        const named = companions > 0 && first.use === live.use && first.noteAnchor?.at === live.noteAnchor?.at;
        note(live.noteAnchor, {
            kind: NoteKind.CardValued,
            read: quote(live.read),
            use: live.use,
            cards: live.cards,
            system: live.system,
            companions: named ? { receiver: quote(live.receiver), count: companions } : null,

            // whatever the use, which the note says: the member read off the last-known view
            final: finalForms.form(finalForms.read({ view: ViewKind.LastKnown, receiver: live.finalArgument, member: live.member, receiverKind: live.receiverKind,
                args: null }), live.optionalTest)
        }, live.member);
    }
    for (const live of plan.liveReads) {
        if (live.kind === NoteKind.CardValued) {
            continue;
        }
        const read = `${quote(live.read)}${live.called ? '()' : ''}`;
        const final = liveFinalForm(live, read);
        note(live.noteAnchor, live.kind === NoteKind.MissingMember ? { kind: live.kind, read, reason: live.reason, final } : { kind: live.kind, read, final },
            `${live.member}${live.called ? '()' : ''}`);
    }

    const notes: IWrittenNote[] = [];
    const noted: INotedRead[] = [];
    for (const { anchor, entries } of entriesAt.values()) {
        const written = notesFor(entries.map(({ entry }) => entry));
        const text = written.flatMap((each) => each.lines).map((line) => `${line}\n${anchor.indent}`)
            .join('');
        edits.push({ start: anchor.at, end: anchor.at, build: () => text });
        notes.push(...written.map((each) => ({ at: anchor.at, ...each })));
        noted.push(...entries.map(({ entry, member }) => ({ kind: entry.kind, member, read: entry.read })));
    }

    return {
        text: applyEdits(original, edits, plan.path),
        rewritten: reads,
        excluded,
        locals: localOf.size,
        methodsGivenParameter: [...givenParameter].map((key) => plan.methods.get(key).name),
        notes,
        notedReads: noted
    };
}


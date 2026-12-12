/**
 * The type-check loop: renders every file, type-checks it in memory, and turns each error into either the
 * narrowing the rewritten read needs or the exclusion of the reads it came from (a card-valued read alone, which
 * then gives a card again). Then re-renders from the original text, until nothing changes.
 */

import { Node, SyntaxKind } from 'ts-morph';
import type { Diagnostic, SourceFile } from 'ts-morph';
import { narrowingChecks } from './cardMembers';
import type { IFilePlan, IReadPlan } from './plan';
import type { GuardCheck, IReadHint, IRenderResult } from './render';
import { renderFile, SENTINEL } from './render';

export interface IFileState {
    readonly plan: IFilePlan;
    readonly original: string;
    readonly sourceFile: SourceFile;
    readonly hints: Map<number, IReadHint>;

    /** Groups left as they are, each with the compile error that excluded it. */
    readonly excludedGroups: Map<string, string>;

    /** Single reads left on the live card: a guard that a live access after it needs. */
    readonly excludedReads: Set<number>;

    /** For each guard kept on the live card, the live uses it narrows the card for (`card.parentCard`, …). */
    readonly keptUses: Map<number, Set<string>>;

    /** Card-valued reads left on the live card because the view could not give their value there. */
    readonly cardValuedReverted: Set<number>;

    /** Reads whose view is narrowed with `.asSameCopy()`: an untyped receiver got the reference's overload. */
    readonly sameCopy: Set<number>;

    /** Reads whose narrowing has been redone once, after a guard before them was kept on the live card. */
    readonly redone: Set<number>;
    readonly repairs: Record<string, number>;
    result: IRenderResult | null;
}

export interface ICheckOutcome {
    readonly passes: number;

    /** Errors still there after the last pass, which the loop could not attribute: a bug in the codemod. */
    readonly unresolved: { file: string; message: string }[];
}

const UNIT_NARROWED = /Unit(InPlay)?Properties/;
const UPGRADE_NARROWED = /Upgrade(InPlay)?Properties/;

export function messageOf(diagnostic: Diagnostic): string {
    const text = diagnostic.getMessageText();
    if (typeof text === 'string') {
        return text;
    }
    const parts: string[] = [];
    for (let chain = text; chain; chain = chain.getNext()?.[0]) {
        parts.push(chain.getMessageText());
    }
    return parts.join(' ');
}

/** An argument that is a card, not a view, which the parameter does not accept. */
const REJECTED_CARD_ARGUMENT = /^Argument of type '(?![^']*Properties)[^']+' is not assignable to parameter of type/;

/**
 * Whether an error rejects a card passed as an argument: its own error, or for a call with overloads (a watcher query
 * that takes a reference or a unit), the error each overload gives.
 */
function rejectsCardArgument(diagnostic: Diagnostic): boolean {
    const text = diagnostic.getMessageText();
    if (typeof text === 'string') {
        return REJECTED_CARD_ARGUMENT.test(text);
    }
    if (REJECTED_CARD_ARGUMENT.test(text.getMessageText())) {
        return true;
    }
    // "No overload matches this call.", then for each overload "Overload i of n, … gave the following error." and its error
    const overloads = text.getMessageText().startsWith('No overload matches this call') ? (text.getNext() ?? []) : [];
    return overloads.length > 0 &&
      overloads.every((overload) => (overload.getNext() ?? []).some((error) => REJECTED_CARD_ARGUMENT.test(error.getMessageText())));
}

/** The rendered range of each rewritten read, from its sentinels. */
function sentinelSpans(text: string): Map<number, { start: number; end: number }> {
    const spans = new Map<number, { start: number; end: number }>();
    const opens = new Map<number, number>();
    const pattern = /\/\*@(\/?)R(\d+)\*\//g;
    for (let match = pattern.exec(text); match; match = pattern.exec(text)) {
        const id = Number(match[2]);
        if (match[1] === '') {
            opens.set(id, match.index + match[0].length);
        } else {
            spans.set(id, { start: opens.get(id), end: match.index });
        }
    }
    return spans;
}

function innermostSpanAt(spans: Map<number, { start: number; end: number }>, position: number): number | null {
    let best: number | null = null;
    let bestSize = Infinity;
    for (const [id, span] of spans) {
        if (span.start <= position && position <= span.end && span.end - span.start < bestSize) {
            best = id;
            bestSize = span.end - span.start;
        }
    }
    return best;
}

/** The assertion that narrows a view to what each guard checks for. */
const ASSERTION_FOR: Readonly<Record<GuardCheck, string>> = {
    hasCost: '.asCosted()',
    canBeExhausted: '.asExhaustable()',
    canBeDamaged: '.asDamageable()'
};

/**
 * The narrowing for a member that only some kinds of card have, on a card the original code did not narrow, where
 * today's read is `undefined` on a card without it. Where only its truth matters, a guard keeps that answer: inside a
 * relational comparison it wraps the comparison, `x.check() && x.member <= n`, which is false where today's
 * `undefined <= n` is false. Where its value is used, an assertion narrows instead (`x.asDamageable().damage`), since
 * no use of the value wants that `undefined`; the report lists each one, because it fails where today's read did not.
 * The views' `canBeDamaged()` and `canBeExhausted()` also ask about the view's moment, so for a unit out of play the
 * guard answers false where today's read throws.
 */
function capabilityFor(read: IReadPlan, check: GuardCheck): IReadHint {
    if (read.comparison) {
        return { guard: { check }, wrap: read.comparison };
    }
    if (read.booleanContext) {
        return { guard: { check } };
    }
    return { chain: ASSERTION_FOR[check], asserted: true };
}

/** The narrowing a rewritten read needs, from the member the compiler cannot find and the type it looked on. */
function repairFor(read: IReadPlan, member: string, type: string): IReadHint | null {
    // Narrowing to a kind: empty when the view is already narrowed; an assertion when the original code's type said
    // the card is that kind, so today's read would throw on any other; `null` when neither holds.
    const asUnit = UNIT_NARROWED.test(type) ? '' : (read.receiverKind === 'unit' ? '.asUnit()' : null);
    const asUpgrade = UPGRADE_NARROWED.test(type) ? '' : (read.receiverKind === 'upgrade' ? '.asUpgrade()' : null);
    switch (member) {
        // only a unit has these, and only in play: today's read throws on anything else
        case 'power':
        case 'hasShield':
        case 'hasExperience':
        case 'hasWeakness':
            return { chain: `${asUnit ?? '.asUnit()'}.asInPlay()` };
        case 'printedPower':
        case 'printedHp':
        case 'defaultArena':
        case 'isAttacking':
            return { chain: asUnit ?? '.asUnit()' };
        case 'printedUpgradePower':
        case 'printedUpgradeHp':
            return { chain: asUpgrade ?? '.asUpgrade()' };

        // a unit in play has these, and so does a base
        case 'isUpgraded':
        case 'damage':
        case 'hp':
        case 'remainingHp':
            return asUnit !== null ? { chain: `${asUnit}.asInPlay()` } : capabilityFor(read, 'canBeDamaged');
        case 'isDefending':
        case 'activeAttack':
            return asUnit !== null ? { chain: asUnit } : capabilityFor(read, 'canBeDamaged');
        case 'exhausted':
            return asUnit !== null ? { chain: `${asUnit}.asInPlay()` } : capabilityFor(read, 'canBeExhausted');

        // a card with no cost reads `undefined` today
        case 'cost':
        case 'printedCost':
            if (asUnit !== null || asUpgrade !== null) {
                return { chain: asUnit ?? asUpgrade };
            }
            return capabilityFor(read, 'hasCost');

        // card-valued: on `Card`, `parentCard` fails unless the card is attached and in play, which on the views means
        // an upgrade in play; a unit's `upgrades` and `capturedUnits` fail unless it is in play
        case 'parentCard':
        case 'parentUnit':
            return { chain: `${UPGRADE_NARROWED.test(type) ? '' : '.asUpgrade()'}.asInPlay()` };
        case 'upgrades':
        case 'capturedUnits':
            return asUnit !== null ? { chain: `${asUnit}.asInPlay()` } : null;
        default:
            return null;
    }
}

/** The reads in the innermost function around a position that has any, as a fallback for an error elsewhere. */
function readsAround(state: IFileState, position: number, spans: Map<number, { start: number; end: number }>): number[] {
    let node: Node | undefined = state.sourceFile.getDescendantAtPos(position);
    for (; node; node = node.getParent()) {
        if (Node.isArrowFunction(node) || Node.isFunctionExpression(node) || Node.isMethodDeclaration(node) || Node.isFunctionDeclaration(node)) {
            const start = node.getStart();
            const end = node.getEnd();
            const inside = [...spans].filter(([, span]) => span.start >= start && span.end <= end).map(([id]) => id);
            if (inside.length > 0) {
                return inside;
            }
        }
    }
    return [...spans.keys()];
}

/**
 * The reads whose value an error outside any read is about: those inside the expression the error is on, or inside
 * the initializer of a local it names, as in `const arena = <read>;` and then `getArenaUnits({ arena: arena })`. An
 * error on a property's name is about the value given to it. Empty when there are none, and the caller falls back to
 * every read around the error.
 */
function readsFlowingInto(state: IFileState, position: number, spans: Map<number, { start: number; end: number }>): number[] {
    let node: Node | undefined = state.sourceFile.getDescendantAtPos(position);
    const parent = node?.getParent();
    if (Node.isPropertyAssignment(parent) && parent.getNameNode() === node) {
        node = parent.getInitializer();
    }
    if (!node) {
        return [];
    }

    const ranges = [{ start: node.getStart(), end: node.getEnd() }];
    const identifiers = Node.isIdentifier(node) ? [node] : node.getDescendantsOfKind(SyntaxKind.Identifier);
    for (const identifier of identifiers) {
        for (const declaration of identifier.getSymbol()?.getDeclarations() ?? []) {
            const initializer = Node.isVariableDeclaration(declaration) && declaration.getSourceFile() === state.sourceFile
                ? declaration.getInitializer()
                : undefined;
            if (initializer) {
                ranges.push({ start: initializer.getStart(), end: initializer.getEnd() });
            }
        }
    }
    return [...spans].filter(([, span]) => ranges.some((range) => range.start <= span.start && span.end <= range.end)).map(([id]) => id);
}

/**
 * The live use an error about a lost narrowing is about, for the note above the guard kept for it: the member read on
 * the live card (`card.parentCard`), or the call the card is passed to.
 */
function liveUseAt(state: IFileState, position: number, rejectsArgument: boolean): string | null {
    const text = (node: Node) => node.getText().replace(SENTINEL, '');
    for (let at: Node | undefined = state.sourceFile.getDescendantAtPos(position); at; at = at.getParent()) {
        const parent = at.getParent();
        if (rejectsArgument && Node.isCallExpression(parent) && parent.getArguments().includes(at)) {
            const callee = parent.getExpression();
            return `passing \`${text(at)}\` to \`${Node.isPropertyAccessExpression(callee) ? callee.getName() : text(callee)}()\``;
        }
        if (!rejectsArgument && Node.isPropertyAccessExpression(at)) {
            const called = Node.isCallExpression(parent) && parent.getExpression() === at;
            return `\`${text(at.getExpression())}.${at.getName()}${called ? '()' : ''}\``;
        }
    }
    return null;
}

/**
 * The rewritten guards that narrowed the card an error is about: kind checks on the same receiver, in the functions
 * around the error. The error's subject is the receiver of the property it cannot find, or the argument it rejects
 * (`context.source` itself in `includes(context.source)`). A guard kept by an earlier error of the same pass is
 * found again, so each live use it narrows for is recorded; one kept in an earlier pass is not rendered, so is not.
 */
function guardsToKeep(state: IFileState, position: number, rejectsArgument: boolean, spans: Map<number, { start: number; end: number }>,
    readsById: Map<number, IReadPlan>): number[] {
    let node: Node | undefined = state.sourceFile.getDescendantAtPos(position);
    let subject: string | null = null;
    for (let at = node; at && !subject; at = at.getParent()) {
        const parent = at.getParent();
        if (rejectsArgument) {
            if (Node.isCallExpression(parent) && parent.getArguments().includes(at)) {
                subject = at.getText();
            }
        } else if (Node.isPropertyAccessExpression(at)) {
            subject = at.getExpression().getText();
        }
    }
    if (!subject) {
        return [];
    }

    const kept: number[] = [];
    for (node = state.sourceFile.getDescendantAtPos(position); node; node = node.getParent()) {
        if (Node.isArrowFunction(node) || Node.isFunctionExpression(node) || Node.isMethodDeclaration(node)) {
            const start = node.getStart();
            const end = node.getEnd();
            for (const [id, span] of spans) {
                const read = readsById.get(id);
                if (span.start >= start && span.end <= end && read && read.receiverText === subject && narrowingChecks.has(read.member)) {
                    kept.push(id);
                }
            }
            if (kept.length > 0) {
                return kept;
            }
        }
    }
    return kept;
}

function bump(state: IFileState, key: string): void {
    state.repairs[key] = (state.repairs[key] ?? 0) + 1;
}

/** One pass over a file's errors. Returns whether it added a hint or an exclusion. */
function learnFrom(state: IFileState, diagnostics: Diagnostic[]): boolean {
    const text = state.sourceFile.getFullText();
    const spans = sentinelSpans(text);
    const readsById = new Map(state.plan.reads.map((read) => [read.id, read]));
    let changed = false;

    // the card-valued reads whose value each read reads
    const ownersOf = new Map<number, number[]>();
    for (const read of state.plan.reads) {
        for (const dependent of read.dependents) {
            ownersOf.set(dependent, [...(ownersOf.get(dependent) ?? []), read.id]);
        }
    }
    const revert = (id: number) => {
        if (!state.cardValuedReverted.has(id)) {
            state.cardValuedReverted.add(id);
            bump(state, 'left a card-valued read on the live card');
            changed = true;
        }
    };

    // A card-valued read goes back to the live card on its own: its value is then a card again, which the reads of
    // it accept, and the other reads on its receiver still go through the view.
    const exclude = (ids: number[], why: string) => {
        for (const id of ids) {
            const read = readsById.get(id);
            if (read?.cardValued) {
                revert(id);
                continue;
            }
            const group = read?.groupKey;
            if (group && !state.excludedGroups.has(group)) {
                state.excludedGroups.set(group, why);
                bump(state, `excluded: ${why}`);
                changed = true;
            }
        }
    };

    for (const diagnostic of diagnostics) {
        const position = diagnostic.getStart() ?? 0;
        const message = messageOf(diagnostic);
        const id = innermostSpanAt(spans, position);
        const missing = (/Property '(\w+)' does not exist on type '([^']+)'/).exec(message);

        // The live card lost the narrowing its own guard gave it, which a live access after the guard needs (a
        // card-valued member, or passing the card on): keep the guard on the card, and rewrite the other reads.
        const rejectsArgument = rejectsCardArgument(diagnostic);
        const lostNarrowing = (missing && !(/Properties/).test(missing[2])) || rejectsArgument;
        if (lostNarrowing) {
            const kept = guardsToKeep(state, position, rejectsArgument, spans, readsById);
            if (kept.length > 0) {
                const use = liveUseAt(state, position, rejectsArgument);
                for (const keptId of kept) {
                    if (!state.excludedReads.has(keptId)) {
                        state.excludedReads.add(keptId);
                        bump(state, 'kept a guard on the live card');
                        changed = true;
                    }
                    if (use) {
                        state.keptUses.set(keptId, (state.keptUses.get(keptId) ?? new Set<string>()).add(use));
                    }
                }
                continue;
            }
        }

        // A read of a card-valued read's value, which is a reference, cannot have the current view's characteristics
        // without `.asSameCopy()`, and that fails once the card it names has moved on: leave the card-valued read live.
        const owners = id !== null ? (ownersOf.get(id) ?? []).filter((owner) => !state.cardValuedReverted.has(owner)) : [];
        if (owners.length > 0 && missing && (/RefProperties/).test(missing[2])) {
            owners.forEach(revert);
            continue;
        }

        // An untyped receiver got the reference's overload: narrow its view to the same copy, which a card always is.
        // On the view rather than on the read, so that a guard can narrow the local after it.
        if (id !== null && missing && (/RefProperties/).test(missing[2])) {
            if (state.sameCopy.has(id)) {
                exclude([id], `no narrowing for '${missing[1]}' on ${missing[2]}`);
            } else {
                state.sameCopy.add(id);
                bump(state, 'narrowed the view with .asSameCopy()');
                changed = true;
            }
            continue;
        }

        if (id !== null && missing && (/Properties/).test(missing[2])) {
            const read = readsById.get(id);
            const existing = state.hints.get(id);

            // A read's narrowing can stop fitting when a guard before it is kept on the live card, as `.asInPlay()`
            // does once `isUnit()` no longer narrows the view: redo it once, for the read's own member, on the type
            // the view has now.
            let repair: IReadHint | null = null;
            if (!existing) {
                repair = repairFor(read, missing[1], missing[2]);
            } else if (!state.redone.has(id)) {
                state.redone.add(id);
                repair = repairFor(read, read.viewName, missing[2]);
            }
            if (repair) {
                state.hints.set(id, repair);
                bump(state, repair.asserted
                    ? `asserted with ${repair.chain} where today's read is undefined`
                    : (repair.chain ? `narrowed with ${repair.chain}` : `guarded with ${repair.guard.check}()`));
                changed = true;
            } else {
                exclude([id], `no narrowing for '${missing[1]}' on ${missing[2]}`);
            }
            continue;
        }

        // The read the error is on, or failing that the reads its value comes from; every read around it only when
        // neither is found. If excluding too few leaves the error, the next pass excludes more.
        const culprits = id !== null ? [id] : readsFlowingInto(state, position, spans);
        exclude(culprits.length > 0 ? culprits : readsAround(state, position, spans), `compile error: ${message.slice(0, 90)}`);
    }
    return changed;
}

function render(state: IFileState, sentinels: boolean): IRenderResult {
    return renderFile(state.original, state.plan, {
        hints: state.hints, excludedGroups: state.excludedGroups, excludedReads: state.excludedReads, keptUses: state.keptUses,
        cardValuedReverted: state.cardValuedReverted, sameCopy: state.sameCopy, sentinels
    });
}

export function checkLoop(states: IFileState[], log: (line: string) => void, maxPasses = 10): ICheckOutcome {
    let active = states.filter((state) => state.plan.reads.length > 0);
    let passes = 0;
    let unresolved: { file: string; message: string }[] = [];

    while (active.length > 0 && passes < maxPasses) {
        passes++;
        for (const state of active) {
            state.result = render(state, true);
            state.sourceFile.replaceWithText(state.result.text);
        }

        const next: IFileState[] = [];
        unresolved = [];
        let errorCount = 0;
        for (const state of active) {
            const diagnostics = state.sourceFile.getPreEmitDiagnostics();
            errorCount += diagnostics.length;
            if (diagnostics.length === 0) {
                continue;
            }
            if (learnFrom(state, diagnostics)) {
                next.push(state);
            } else {
                unresolved.push(...diagnostics.map((diagnostic) => ({ file: state.plan.path, message: messageOf(diagnostic) })));
            }
        }
        log(`[lki-codemod] pass ${passes}: ${active.length} files checked, ${errorCount} errors, ${next.length} files to re-render`);
        active = next;
    }

    // leave every file with its final text, without sentinels
    for (const state of states) {
        if (state.plan.reads.length > 0) {
            state.result = render(state, false);
            state.sourceFile.replaceWithText(state.result.text);
        }
    }
    return { passes, unresolved };
}

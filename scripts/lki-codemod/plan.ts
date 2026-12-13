/**
 * Turns the typed analysis of a file into plain data keyed by position in the original text: what each read is,
 * which group it belongs to, and how `cardStates` reaches it. Rendering works from this and an untyped parse, so
 * the type-check loop can re-render from the original text as often as it needs.
 */

import * as path from 'path';
import { Node, SyntaxKind, ts } from 'ts-morph';
import type { CallExpression, ClassDeclaration, MethodDeclaration, PropertyAccessExpression, SourceFile } from 'ts-morph';
import type { FunctionLike, ICardRead, IFileAnalysis, ILegacyLkiRead, LegacyLkiMember, ReceiverKind } from './analysis';
import { cardKindOf, cardPickedOutOf, currentViewOf, insideCasts, isCardType, legacyLkiMemberNamed, outsideCasts, unparenthesized } from './analysis';
import { cardArrayMembers, cardMembers, cardValuedMembers, selectorCallbacks, ViewKind } from './cardMembers';
import type { MissingMemberReason } from './notes';
import { CardValuedUse, NOTE_MARKER, NoteKind } from './notes';

export const SETUP_METHODS = new Set(['setupCardAbilities', 'setupLeaderSideAbilities', 'setupLeaderUnitSideAbilities']);

export interface IRange {
    readonly start: number;
    readonly end: number;
}

export interface ILocalOwner extends IRange {
    readonly body: IRange;

    /** An expression body without its parentheses: `({ … })` returns `{ … }` once the body is a block. */
    readonly returned: IRange;

    /** For an arrow, the end of its `=>`: a block body starts there, on the same line. */
    readonly arrowEnd: number | null;
    readonly bodyIsBlock: boolean;

    /** Whether the receiver can be missing when the function runs. */
    readonly mayBeMissing: boolean;

    /**
     * Whether the function dereferences the receiver every time it runs to its end (`receiver.member` outside any
     * branch, short circuit, loop or nested function, and before any `return`). Today that throws if the receiver is
     * missing, so a local made at the top, which throws there instead, changes nothing; otherwise a receiver that may
     * be missing gets no local, and its reads are written inline where they are.
     */
    readonly dereferenced: boolean;
}

/** Where a note goes: before the statement or property that holds the read it is about. */
export interface INoteAnchor {
    readonly at: number;
    readonly indent: string;

    /**
     * The migration notes already on that statement or property and on those around it, from an earlier run. A read
     * one of them has as a subject (`isNotedIn` in `notes.ts`) is noted already, though the rewrite may have moved it since
     * (into the `return` of a body that was an expression); a read one only mentions, as a kept guard's note names its
     * use, is not.
     */
    readonly notes: readonly string[];
}

export interface IReadPlan {
    readonly id: number;
    readonly member: string;
    readonly viewName: string;

    /**
     * A card-valued member read through the view (`cardCurrent.asInPlay().parentCard`): its value is a reference,
     * which the reads in {@link dependents} read through the getter in turn.
     */
    readonly cardValued: boolean;

    /**
     * For a card-valued read: the reads that read its value, through it (`….parentCard.title`) or through a callback
     * over it (`u.isShield()` in `….upgrades.some((u) => u.isShield())`). It goes through the view only while each of
     * them goes through the getter, since a reference has no members of its own.
     */
    readonly dependents: readonly number[];

    /** Where the note goes if the read is left on the live card. */
    readonly noteAnchor: INoteAnchor | null;

    /**
     * An in-play guard: `isInPlay()`. Where the same group reads in-play members from the last-known view, it guards
     * them, so it becomes that view's `wasInPlay()` (plan, step 3.2). Decided when rendering, from the reads rewritten.
     * `isAttached()` is never one, even on a card that can only be an upgrade: it asks whether the card is attached
     * now, which is what "if attached unit is …" asks (the ruling on Darth Maul's Lightsaber, 2025-09-29), so it stays
     * the current view's presence read (revised 2026-12-13).
     */
    readonly inPlayGuard: boolean;

    /** Whether the member is a method on the view. A renamed accessor (`getPower()`) is called on the card only. */
    readonly calledOnView: boolean;
    readonly view: ViewKind;

    /** The property access, and the call around it when the member is called. */
    readonly access: IRange;
    readonly call: IRange | null;

    /** The text between the call's parentheses. */
    readonly callArgs: IRange | null;
    readonly receiver: IRange;
    readonly receiverText: string;
    readonly receiverKind: ReceiverKind;

    /** The receiver as the getter's argument, without the parentheses around it. */
    readonly getterArgument: IRange;
    readonly getterArgumentText: string;

    /**
     * The receiver as the getter's argument in the note's final form, without the casts and parentheses around it:
     * card files stop importing card types at D-40's C11.
     */
    readonly finalArgument: IRange;

    /**
     * What the last `?.` in the read tests, without casts: the receiver of `receiver?.member`, `card.activeAttack` in
     * `card.activeAttack?.getSingleTarget().isUnit()`. The note's final form tests it first. `null` without one.
     */
    readonly optionalTest: IRange | null;

    /** Reads with the same group are excluded together: the function they are grouped in, and the receiver. */
    readonly groupKey: string;

    /** The function that owns a stable receiver, and its body, where the local goes. `null`: the read is written inline. */
    readonly localOwner: ILocalOwner | null;

    /** The local's base name, from the receiver: `card`, `source`, `unit` … */
    readonly localBase: string | null;

    /** The method the read is in, and whether `cardStates` is already in scope there. */
    readonly methodKey: string | null;
    readonly cardStatesInScope: boolean;

    /**
     * `self`: the read is `receiver?.member`, which becomes `local?.member` on a local made only when the receiver is
     * there. `elsewhere`: a `?.` inside the receiver or on the call, which the rewrite cannot keep.
     */
    readonly optional: 'self' | 'elsewhere' | null;

    /** Whether only the read's truthiness is used: under `!`, in `&&` or `||`, or as a condition. */
    readonly booleanContext: boolean;

    /** The relational comparison (`<`, `<=`, `>`, `>=`) the read is an operand of, if any. */
    readonly comparison: IRange | null;
}

interface ILiveReadPlanBase {
    readonly member: string;

    /** The code the note quotes, and whether it is called, which the quote shows as `()`. */
    readonly read: IRange;
    readonly called: boolean;

    /** The text between the call's parentheses, where the member is called. */
    readonly callArgs: IRange | null;

    /**
     * The read's value, with any parentheses, cast or `!` around it, as another read's receiver has it. For a card-valued
     * member, where it is used, after what hands it on ({@link ICardValuedUse.usedAs}): one of its cards picked out of
     * it is the receiver of `context.source.upgrades[0].title`.
     */
    readonly value: IRange;

    /** The receiver of the member read. */
    readonly receiver: IRange;

    /** The receiver without the casts and parentheses around it, as the note's final form has it ({@link IReadPlan.finalArgument}). */
    readonly finalArgument: IRange;

    /**
     * What the last `?.` in the read tests ({@link IReadPlan.optionalTest}); for the legacy last-known information, the
     * last in what holds it, since the final form reads the card instead of the struct.
     */
    readonly optionalTest: IRange | null;
    readonly noteAnchor: INoteAnchor | null;
}

/** A card-valued member used as a card. */
export interface ICardValuedReadPlan extends ILiveReadPlanBase {
    readonly kind: NoteKind.CardValued;

    /** How its value is used. */
    readonly use: CardValuedUse;

    /** Whether what uses it takes cards, not a card: its value is still cards there (`upgrades`), or it is in an array. */
    readonly cards: boolean;

    /** For one handed to a system: where the call that makes the system starts, which tells two apart. */
    readonly system: number | null;

    /** Its group, as {@link IReadPlan.groupKey}. */
    readonly groupKey: string;

    /**
     * The card-valued members read on the same receiver in the same function whose values go through the getter, so
     * that they stay on the live card with it: those whose values are read in turn, which the plan leaves out, and those
     * that are the getter's argument already, as a rerun finds them.
     */
    readonly companions: number;

    /** What the original code's type says the receiver is, which decides the narrowing in the note's final form. */
    readonly receiverKind: ReceiverKind;
}

/** A member of `Card` the views do not have, and why. */
export interface IMissingMemberReadPlan extends ILiveReadPlanBase {
    readonly kind: NoteKind.MissingMember;
    readonly reason: MissingMemberReason;
}

/** Where a read of the legacy last-known information gets it, for the note's final form, which reads the card instead. */
export interface ILegacyHolding {

    /** What has the member that holds it, without casts: the event, `event` in `event.lastKnownInformation`. */
    readonly holder: IRange;

    /** The member that holds it, which says which card it is about: the event's, or the attack's attacker or defenders. */
    readonly member: LegacyLkiMember;

    /** The field read off it (`type`, `card`); `null` where nothing is, for the struct itself or the defenders' array. */
    readonly field: string | null;
}

/** The legacy last-known information. */
export interface ILegacyLkiReadPlan extends ILiveReadPlanBase {
    readonly kind: NoteKind.LegacyLki;

    /** Where it gets it; `null` where only its type says it is the struct (`CostHelpers.getExploitedUnits(…)`). */
    readonly legacy: ILegacyHolding | null;
}

/** Two cards compared, an in-play id's and the other id's, in place of the comparison of their in-play ids. */
export interface IComparedCards {
    readonly left: IRange;
    readonly operator: string;
    readonly right: IRange;
}

/**
 * How an in-play id is compared, for the note's final form: the comparison of references that D-40's flip leaves in
 * place of it (register §E), which card code often writes beside it already.
 */
export interface IInPlayIdUse {

    /** The equality (`===`, `!==`, `==`, `!=`) the id is an operand of. */
    readonly comparison: IRange | null;

    /** Where the other operand is a card's in-play id too: the two cards, compared as the ids are. */
    readonly cards: IComparedCards | null;

    /**
     * Where the other operand is a member of something else (a watcher's entry): the comparison of the card with a
     * member of that, which is an operand of the same `&&` or `||` (`cardPlay.card !== context.source` beside
     * `cardPlay.inPlayId !== context.source.inPlayId`).
     */
    readonly partner: IRange | null;
}

/** An in-play id. */
export interface IInPlayIdReadPlan extends ILiveReadPlanBase {
    readonly kind: NoteKind.InPlayId;
    readonly use: IInPlayIdUse;
}

/**
 * A read the codemod leaves on the live card with a note of its own kind: a card-valued member used as a card, a
 * member the views do not have, the legacy last-known information, or an in-play id. Nothing rewrites it.
 */
export type ILiveReadPlan = ICardValuedReadPlan | IMissingMemberReadPlan | ILegacyLkiReadPlan | IInPlayIdReadPlan;

export interface IMethodPlan {
    readonly key: string;
    readonly name: string;
    readonly kind: 'setup' | 'helper' | 'unthreadable';
    readonly unthreadableReason: string | null;

    /** Where to add the parameter: the end of the last parameter, or just inside `(`. */
    readonly parameterInsertAt: number;
    readonly parameterCount: number;
    readonly hasCardStatesParameter: boolean;

    /** `this.method(…)` calls in the class: where to add the argument, and the method each one is in. */
    readonly callSites: { readonly insertAt: number; readonly hasArguments: boolean; readonly inMethodKey: string | null }[];
}

export interface IFilePlan {
    readonly path: string;
    readonly reads: IReadPlan[];

    /** The reads left on the live card with a note of their own kind, in the order they come. */
    readonly liveReads: ILiveReadPlan[];
    readonly methods: Map<string, IMethodPlan>;

    /** Where a new import goes: the end of the last import declaration, or 0. */
    readonly importInsertAt: number;
    readonly hasCardStateGetterImport: boolean;
    readonly cardStateGetterModule: string;

    /** Identifiers already used in the file, so new locals do not collide with them. */
    readonly usedNames: ReadonlySet<string>;

    /** The comments in the file, in order, which a note's quote of the code leaves out. */
    readonly comments: readonly IRange[];

    /** The argument lists of the calls handed a function, which a note's final form shortens to `…`. */
    readonly callbackArguments: readonly IRange[];

    /** The card-valued members read on cards, which a note's final form reads off the card's view where it hands one to the getter. */
    readonly cardValuedAccesses: readonly ICardValuedAccess[];

    /** The cards D-40 hands card code as current views, which a note's final form reads directly. */
    readonly finalViews: readonly IFinalView[];
}

/**
 * A card-valued member read on a card (`context.source.parentCard`, `event.card.upgrades`). Once D-40 is done the card
 * is a reference, which has no such member, so where a note's final form hands the member's value, or one of its cards,
 * to the getter, it reads the member off the card's last-known view instead (`render.ts`).
 */
export interface ICardValuedAccess {

    /** The member read, with any parentheses or casts around the card. */
    readonly access: IRange;

    /** For an array of cards, the card picked out of it, if one is (`upgrades[0]`, `upgrades.find(…)`). */
    readonly picked: IRange | null;

    /** The card, without the casts and parentheses around it. */
    readonly card: IRange;
    readonly member: string;

    /** What the card's type says it is (`cardKindOf` in `analysis.ts`), which decides the narrowing. */
    readonly cardKind: ReceiverKind;
}

/**
 * A card D-40 hands card code as its current view (`currentViewOf` in `analysis.ts`), which a note's final form reads
 * directly rather than through the getter (`render.ts`).
 */
export interface IFinalView {
    readonly view: IRange;

    /** The name the switches give it where the code names it (`cardCurrent`); `null` keeps the code as it is. */
    readonly name: string | null;
}

const range = (node: Node): IRange => ({ start: node.getStart(), end: node.getEnd() });

/** The cards in a file that D-40 hands card code as current views ({@link IFinalView}). */
export function finalViewsOf(sourceFile: SourceFile): IFinalView[] {
    const views: IFinalView[] = [];
    sourceFile.forEachDescendant((node) => {
        const view = currentViewOf(node);
        if (view) {
            views.push({ view: range(node), name: view.name });
        }
    });
    return views;
}

/**
 * The card-valued members read on cards in a file ({@link ICardValuedAccess}), which a note's final form reads off the
 * card's view where it hands one to the getter.
 */
export function cardValuedAccessesOf(sourceFile: SourceFile): ICardValuedAccess[] {
    return sourceFile.getDescendantsOfKind(SyntaxKind.PropertyAccessExpression)
        .filter((access) => cardValuedMembers.has(access.getName()))
        .flatMap((access): ICardValuedAccess[] => {
            const card = insideCasts(access.getExpression());
            const cardKind = cardKindOf(card);
            const picked = cardArrayMembers.has(access.getName()) ? cardPickedOutOf(access) : null;
            return cardKind ? [{ access: range(access), picked: picked ? range(picked) : null, card: range(card), member: access.getName(), cardKind }] : [];
        });
}

/** The text between a call's parentheses. */
export function argumentsOf(call: CallExpression): IRange {
    return { start: call.getFirstChildByKindOrThrow(SyntaxKind.OpenParenToken).getEnd(), end: call.getLastChildByKindOrThrow(SyntaxKind.CloseParenToken).getStart() };
}

/** The argument lists of the calls in a node that are handed a function (`find(…)`), which a note's final form shortens to `…`. */
export function callbackArgumentsOf(node: Node): IRange[] {
    return node.getDescendantsOfKind(SyntaxKind.CallExpression)
        .filter((call) => call.getArguments().some((argument) => Node.isArrowFunction(argument) || Node.isFunctionExpression(argument)))
        .map(argumentsOf);
}

/**
 * What the last `?.` in a chain of member reads, element reads and calls tests, through casts and parentheses: `a.b`
 * in `a.b?.c.d()`, and `a` in `a?.b`. `null` where the chain has none.
 */
export function optionalTestOf(node: Node): Node | null {
    for (let at: Node = node; Node.isPropertyAccessExpression(at) || Node.isElementAccessExpression(at) || Node.isCallExpression(at);
        at = insideCasts(at.getExpression())) {
        if (at.hasQuestionDotToken()) {
            return insideCasts(at.getExpression());
        }
    }
    return null;
}

const EQUALITY = new Set([SyntaxKind.EqualsEqualsEqualsToken, SyntaxKind.ExclamationEqualsEqualsToken, SyntaxKind.EqualsEqualsToken,
    SyntaxKind.ExclamationEqualsToken]);
const LOGICAL = new Set([SyntaxKind.AmpersandAmpersandToken, SyntaxKind.BarBarToken]);

/** The operands of a chain of `&&` and `||`, through parentheses: the node itself where it is none. */
function logicalOperandsOf(node: Node): Node[] {
    const inner = unparenthesized(node);
    return Node.isBinaryExpression(inner) && LOGICAL.has(inner.getOperatorToken().getKind())
        ? [...logicalOperandsOf(inner.getLeft()), ...logicalOperandsOf(inner.getRight())]
        : [inner];
}

/**
 * The comparison of a card with a member of what holds the other in-play id, among the operands of the `&&` and `||`
 * around an in-play id's comparison, the nearest first: `cardPlay.card !== context.source` beside
 * `cardPlay.inPlayId !== context.source.inPlayId`, where `card` is `context.source` and `holder` is `cardPlay`.
 */
function partnerOf(comparison: Node, card: string, holder: string): Node | null {
    const comparesCard = (operand: Node) => {
        if (!Node.isBinaryExpression(operand) || !EQUALITY.has(operand.getOperatorToken().getKind())) {
            return false;
        }
        const sides = [operand.getLeft(), operand.getRight()].map((side) => insideCasts(side).getText());
        return sides.some((side, index) => side === card && sides[1 - index].startsWith(`${holder}.`));
    };
    for (let at: Node = comparison, parent = at.getParent(); parent; at = parent, parent = parent.getParent()) {
        if (Node.isParenthesizedExpression(parent)) {
            continue;
        }
        if (!Node.isBinaryExpression(parent) || !LOGICAL.has(parent.getOperatorToken().getKind())) {
            return null;
        }
        const partner = logicalOperandsOf(parent.getLeft() === at ? parent.getRight() : parent.getLeft()).find(comparesCard);
        if (partner) {
            return partner;
        }
    }
    return null;
}

/**
 * How an in-play id is compared ({@link IInPlayIdUse}), given the in-play ids read on cards in the file, which tell
 * one compared with another card's from one compared with a member of something else.
 */
export function inPlayIdUseOf(node: PropertyAccessExpression, cardIds: ReadonlySet<Node>): IInPlayIdUse {
    const value = outsideCasts(node);
    const comparison = value.getParent();
    if (!Node.isBinaryExpression(comparison) || !EQUALITY.has(comparison.getOperatorToken().getKind())) {
        return { comparison: null, cards: null, partner: null };
    }
    const isLeft = comparison.getLeft() === value;
    const other = insideCasts(isLeft ? comparison.getRight() : comparison.getLeft());
    const card = insideCasts(node.getExpression());
    if (Node.isPropertyAccessExpression(other) && cardIds.has(other)) {
        const otherCard = insideCasts(other.getExpression());
        return {
            comparison: range(comparison),
            cards: { left: range(isLeft ? card : otherCard), operator: comparison.getOperatorToken().getText(), right: range(isLeft ? otherCard : card) },
            partner: null
        };
    }
    const partner = Node.isPropertyAccessExpression(other) ? partnerOf(comparison, card.getText(), insideCasts(other.getExpression()).getText()) : null;
    return { comparison: range(comparison), cards: null, partner: partner ? range(partner) : null };
}

/** Where a read of the legacy last-known information gets it ({@link ILegacyHolding}); `null` where only its type says so. */
function legacyHoldingOf(read: ILegacyLkiRead): ILegacyHolding | null {
    const holding = read.holding;
    const member = holding ? legacyLkiMemberNamed(holding.getName()) : undefined;
    if (!holding || !member) {
        return null;
    }
    return { holder: range(insideCasts(holding.getExpression())), member, field: read.node === holding ? null : read.member };
}

function methodKeyOf(method: MethodDeclaration): string {
    return `${method.getName()}@${method.getStart()}`;
}

function capitalize(text: string): string {
    return text.charAt(0).toUpperCase() + text.slice(1);
}

function uncapitalize(text: string): string {
    return text.charAt(0).toLowerCase() + text.slice(1);
}

/**
 * A receiver as the getter's argument, `(context.target as IUnitCard)` as `context.target as IUnitCard`: the call's
 * parentheses take the place of its own, except around a comma expression, which they would split into arguments.
 */
function getterArgumentOf(receiver: Node): Node {
    const inner = unparenthesized(receiver);
    return Node.isBinaryExpression(inner) && inner.getOperatorToken().getKind() === SyntaxKind.CommaToken ? receiver : inner;
}

/** Whether the parameter is assigned anywhere in the function, which would make a local of it go stale. */
function isReassigned(parameterName: string, fn: FunctionLike): boolean {
    return fn.getDescendantsOfKind(SyntaxKind.BinaryExpression).some((binary) => {
        const left = binary.getLeft();
        const kind = binary.getOperatorToken().getKind();
        return Node.isIdentifier(left) && left.getText() === parameterName &&
          kind >= SyntaxKind.FirstAssignment && kind <= SyntaxKind.LastAssignment;
    });
}

/** Receivers that always hold a card when the function runs: the parameter itself, its `.source`, a player's base. */
const ALWAYS_PRESENT = /^\w+(?:\.source|(?:\.player)?(?:\.opponent)?\.base)?$/;

/**
 * A local's base name from its receiver: the last name in the chain, with `opponent.base` kept apart from a
 * player's own. `event.card` is `card`, since `eventCard` would read as a card of the event type, and a
 * context's `source`, the ability's own card, and its `target` are `sourceCard` and `targetCard`.
 */
function baseNameOf(receiverText: string): string {
    const names = receiverText.split('.');
    const last = names[names.length - 1];
    const previous = names[names.length - 2];
    if (last === 'base' && previous === 'opponent') {
        return `${previous}${capitalize(last)}`;
    }
    if (last === 'source' || last === 'target') {
        return `${last}Card`;
    }
    return last;
}

const SHORT_CIRCUIT = new Set([SyntaxKind.AmpersandAmpersandToken, SyntaxKind.BarBarToken, SyntaxKind.QuestionQuestionToken,
    SyntaxKind.AmpersandAmpersandEqualsToken, SyntaxKind.BarBarEqualsToken, SyntaxKind.QuestionQuestionEqualsToken]);

const isFunctionLike = (node: Node) => Node.isArrowFunction(node) || Node.isFunctionExpression(node) || Node.isFunctionDeclaration(node) ||
  Node.isMethodDeclaration(node) || Node.isConstructorDeclaration(node) || Node.isGetAccessorDeclaration(node) || Node.isSetAccessorDeclaration(node);

/** Whether a call or member access is part of an optional chain, so that what it is given may not be evaluated. */
function inOptionalChain(node: Node): boolean {
    for (let at: Node = node; Node.isPropertyAccessExpression(at) || Node.isElementAccessExpression(at) || Node.isCallExpression(at) ||
      Node.isNonNullExpression(at); at = at.getExpression()) {
        if (!Node.isNonNullExpression(at) && at.hasQuestionDotToken()) {
            return true;
        }
    }
    return false;
}

/** Whether a statement can leave the function before the statements after it run: a `return` or `throw` in it. */
function canExitEarly(statement: Node): boolean {
    if (Node.isReturnStatement(statement) || Node.isThrowStatement(statement)) {
        return true;
    }
    let exits = false;
    statement.forEachDescendant((node, traversal) => {
        if (isFunctionLike(node) || Node.isClassDeclaration(node) || Node.isClassExpression(node)) {
            traversal.skip();
        } else if (Node.isReturnStatement(node) || Node.isThrowStatement(node)) {
            exits = true;
            traversal.stop();
        }
    });
    return exits;
}

/**
 * Whether a node in a function's body is evaluated every time the function runs to its end: not on the right of a
 * short circuit, in a branch or a loop's body, under `?.`, in a nested function, or after a statement that can return.
 */
function isEvaluatedOnEveryPath(node: Node, owner: FunctionLike): boolean {
    const body = owner.getBody();
    for (let child: Node = node, parent = node.getParent(); child !== body; child = parent, parent = parent.getParent()) {
        if (!parent || isFunctionLike(parent) || Node.isClassDeclaration(parent) || Node.isClassExpression(parent)) {
            return false;
        }
        if (Node.isBinaryExpression(parent) && SHORT_CIRCUIT.has(parent.getOperatorToken().getKind()) && parent.getRight() === child) {
            return false;
        }
        if (Node.isConditionalExpression(parent) && parent.getCondition() !== child) {
            return false;
        }
        if ((Node.isCallExpression(parent) || Node.isElementAccessExpression(parent)) && parent.getExpression() !== child && inOptionalChain(parent)) {
            return false;
        }
        if ((Node.isIfStatement(parent) || Node.isSwitchStatement(parent) || Node.isWhileStatement(parent) || Node.isForOfStatement(parent) ||
          Node.isForInStatement(parent)) && parent.getExpression() !== child) {
            return false;
        }
        if (Node.isForStatement(parent) && parent.getInitializer() !== child) {
            return false;
        }
        if (Node.isDoStatement(parent) || Node.isCaseBlock(parent) || Node.isCaseClause(parent) || Node.isDefaultClause(parent) ||
          Node.isTryStatement(parent) || Node.isCatchClause(parent) || Node.isLabeledStatement(parent)) {
            return false;
        }
        if (Node.isBlock(parent)) {
            const statements: Node[] = parent.getStatements();
            if (statements.slice(0, statements.indexOf(child)).some(canExitEarly)) {
                return false;
            }
        }
    }
    return true;
}

/**
 * Whether the function dereferences the receiver every time it runs to its end, so that a missing receiver throws
 * today: a member read on it, without `?.`, that is evaluated on every path ({@link isEvaluatedOnEveryPath}).
 */
function dereferencesOnEveryPath(owner: FunctionLike, receiverText: string): boolean {
    return owner.getDescendants().some((node) => (Node.isPropertyAccessExpression(node) || Node.isElementAccessExpression(node)) &&
      !node.hasQuestionDotToken() && node.getExpression().getText() === receiverText && isEvaluatedOnEveryPath(node, owner));
}

/**
 * The function that owns a receiver a local can hold, and the local's base name. The receiver must be a parameter of
 * that function, or a chain of property reads on one (`context.source`, `event.card`, `context.player.base`), with no
 * call in it: evaluating it once at the top of the function then gives what every read gave. Anything else, such as
 * `this.getTarget(context)`, is written inline. So is a receiver that reads the legacy last-known information
 * (`event.lastKnownInformation.card`, `legacyReads`), whose note quotes it above the statement it is in: a local
 * would move it to the top of the function, away from its note.
 */
function localOwnerOf(read: ICardRead, legacyReads: readonly IRange[]): { owner: FunctionLike; base: string; mayBeMissing: boolean } | null {
    const receiver = read.node.getExpression();
    if (legacyReads.some((legacy) => receiver.getStart() <= legacy.start && legacy.end <= receiver.getEnd())) {
        return null;
    }
    let root: Node = receiver;
    while (Node.isPropertyAccessExpression(root) && !root.hasQuestionDotToken()) {
        root = root.getExpression();

        // A step through a card (`context.source.parentCard`) can be a zone-gated getter that throws where the
        // original code never evaluated it, so such a receiver is not hoisted.
        if (root !== receiver && isCardType(root.getType())) {
            return null;
        }
    }
    if (!Node.isIdentifier(root)) {
        return null;
    }

    const declaration = root.getSymbol()?.getDeclarations()[0];
    if (!declaration || !Node.isParameterDeclaration(declaration)) {
        return null;
    }
    const owner = declaration.getParent() as FunctionLike;
    if (isReassigned(root.getText(), owner)) {
        return null;
    }
    const text = receiver.getText();
    return { owner, base: baseNameOf(text), mayBeMissing: !ALWAYS_PRESENT.test(text) };
}

function optionalOf(read: ICardRead): 'self' | 'elsewhere' | null {
    const parent = read.node.getParent();
    if (Node.isCallExpression(parent) && parent.hasQuestionDotToken()) {
        return 'elsewhere';
    }
    for (let node: Node = read.node.getExpression(); Node.isPropertyAccessExpression(node) || Node.isCallExpression(node) ||
      Node.isElementAccessExpression(node); node = node.getExpression()) {
        if ((Node.isPropertyAccessExpression(node) || Node.isCallExpression(node) || Node.isElementAccessExpression(node)) && node.hasQuestionDotToken()) {
            return 'elsewhere';
        }
    }
    return read.node.hasQuestionDotToken() ? 'self' : null;
}

const RELATIONAL = new Set([SyntaxKind.LessThanToken, SyntaxKind.LessThanEqualsToken, SyntaxKind.GreaterThanToken, SyntaxKind.GreaterThanEqualsToken]);

/** The read as an expression: the call around it when it is called. */
function outermostOf(read: ICardRead): Node {
    const parent = read.node.getParent();
    return read.called && Node.isCallExpression(parent) ? parent : read.node;
}

const ARRAY_PREDICATES = new Set(['filter', 'some', 'every', 'find', 'findIndex', 'findLast']);

/**
 * Whether a function's result is only tested for truth: a selector callback, any `condition`, a trigger's `when`
 * handler, or the callback of an array predicate such as `filter`.
 */
function isPredicate(fn: Node): boolean {
    const parent = fn.getParent();
    if (Node.isPropertyAssignment(parent) && parent.getInitializer() === fn) {
        if (selectorCallbacks.has(parent.getName()) || parent.getName() === 'condition') {
            return true;
        }
        const handlers = parent.getParent();
        const when = handlers?.getParent();
        return Node.isObjectLiteralExpression(handlers) && Node.isPropertyAssignment(when) && when.getName() === 'when';
    }
    if (Node.isCallExpression(parent) && parent.getArguments()[0] === fn) {
        const callee = parent.getExpression();
        return Node.isPropertyAccessExpression(callee) && ARRAY_PREDICATES.has(callee.getName());
    }
    return false;
}

function isBooleanContext(read: ICardRead): boolean {
    let node = outermostOf(read);
    let parent = node.getParent();
    while (Node.isParenthesizedExpression(parent)) {
        node = parent;
        parent = parent.getParent();
    }

    // what a predicate returns: an arrow's expression body, or a `return` in its block
    if (Node.isArrowFunction(parent) && parent.getBody() === node) {
        return isPredicate(parent);
    }
    if (Node.isReturnStatement(parent)) {
        const fn = parent.getFirstAncestor((ancestor) => Node.isArrowFunction(ancestor) || Node.isFunctionExpression(ancestor) ||
          Node.isMethodDeclaration(ancestor) || Node.isFunctionDeclaration(ancestor));
        return !!fn && isPredicate(fn);
    }

    if (Node.isPrefixUnaryExpression(parent)) {
        return parent.getOperatorToken() === SyntaxKind.ExclamationToken;
    }
    if (Node.isBinaryExpression(parent)) {
        const kind = parent.getOperatorToken().getKind();
        return kind === SyntaxKind.AmpersandAmpersandToken || kind === SyntaxKind.BarBarToken;
    }
    if (Node.isConditionalExpression(parent)) {
        return parent.getCondition() === node;
    }
    return (Node.isIfStatement(parent) || Node.isWhileStatement(parent)) && parent.getExpression() === node;
}

function comparisonOf(read: ICardRead): IRange | null {
    const parent = outermostOf(read).getParent();
    if (Node.isBinaryExpression(parent) && RELATIONAL.has(parent.getOperatorToken().getKind())) {
        return range(parent);
    }
    return null;
}

function planMethods(cardClass: ClassDeclaration | undefined): Map<string, IMethodPlan> {
    const methods = new Map<string, IMethodPlan>();
    if (!cardClass) {
        return methods;
    }

    const classMethods = cardClass.getMethods();
    for (const method of classMethods) {
        const name = method.getName();
        const parameters = method.getParameters();
        const closeParen = method.getFirstChildByKind(SyntaxKind.CloseParenToken);
        const parameterInsertAt = parameters.length > 0 ? parameters[parameters.length - 1].getEnd() : (closeParen?.getStart() ?? method.getStart());

        let kind: IMethodPlan['kind'];
        let unthreadableReason: string | null = null;
        // each reason is a clause, which the report lists and the note above a read left live gives
        if (SETUP_METHODS.has(name)) {
            kind = 'setup';
        } else if (method.isStatic()) {
            kind = 'unthreadable';
            unthreadableReason = `\`${name}\` is static, so \`this.${name}(…)\` calls do not reach it`;
        } else if (method.hasOverrideKeyword() || method.isAbstract()) {
            kind = 'unthreadable';
            unthreadableReason = name === 'setupStateWatchers'
                ? '`setupStateWatchers` does not receive `cardStates`'
                : `\`${name}\` overrides an engine method, whose parameters the engine fixes`;
        } else {
            kind = 'helper';
        }

        // Every reference to a helper must be a direct `this.helper(…)` call, or the parameter cannot be added.
        const callSites: IMethodPlan['callSites'][number][] = [];
        if (kind === 'helper') {
            for (const access of cardClass.getDescendantsOfKind(SyntaxKind.PropertyAccessExpression)) {
                if (access.getName() !== name || access.getExpression().getKind() !== SyntaxKind.ThisKeyword) {
                    continue;
                }
                const call = access.getParent();
                if (!Node.isCallExpression(call) || call.getExpression() !== access) {
                    kind = 'unthreadable';
                    unthreadableReason = `\`${name}\` is passed as a value, so a parameter cannot be added to its calls`;
                    break;
                }
                const args = call.getArguments();
                const closeParenOfCall = call.getLastChildByKind(SyntaxKind.CloseParenToken);
                const callerMethod = call.getFirstAncestorByKind(SyntaxKind.MethodDeclaration);
                callSites.push({
                    insertAt: args.length > 0 ? args[args.length - 1].getEnd() : (closeParenOfCall?.getStart() ?? call.getEnd() - 1),
                    hasArguments: args.length > 0,
                    inMethodKey: callerMethod && callerMethod.getParent() === cardClass ? methodKeyOf(callerMethod) : null
                });
            }
        }

        methods.set(methodKeyOf(method), {
            key: methodKeyOf(method),
            name,
            kind,
            unthreadableReason,
            parameterInsertAt,
            parameterCount: parameters.length,
            hasCardStatesParameter: parameters.some((parameter) => parameter.getName() === 'cardStates'),
            callSites
        });
    }
    return methods;
}

/**
 * ESLint's directive for the line after it, which a note put between them would take for itself. TypeScript's
 * `@ts-expect-error` looks past comment lines, and needs no such care.
 */
const NEXT_LINE_DIRECTIVE = /^\/[/*]\s*eslint-disable-next-line\b/;

/** The text before an offset on its line, if it is only spaces and tabs: the indentation of what starts its line there. */
function indentBefore(text: string, offset: number): string | null {
    const indent = text.slice(text.lastIndexOf('\n', offset - 1) + 1, offset);
    return (/^[ \t]*$/).test(indent) ? indent : null;
}

/**
 * The statement or object property that holds a node and starts its own line, for a note above it, and above any
 * `// eslint-disable-next-line` directly above it. Never an expression: a comment there could follow a `return` and end
 * it.
 */
function noteAnchorOf(node: Node): INoteAnchor | null {
    const text = node.getSourceFile().getFullText();
    const notes: string[] = [];
    let anchor: { at: number; indent: string } | null = null;
    for (let at = node.getParent(); at; at = at.getParent()) {
        if (!Node.isPropertyAssignment(at) && !Node.isStatement(at)) {
            continue;
        }
        const comments = at.getLeadingCommentRanges();
        if (comments.some((comment) => comment.getText().includes(NOTE_MARKER))) {
            notes.push(comments.map((comment) => comment.getText()).join('\n'));
        }
        const indent = indentBefore(text, at.getStart());
        if (anchor || indent === null) {
            continue;
        }
        let start = at.getStart();
        for (const comment of [...comments].reverse()) {
            const between = text.slice(comment.getEnd(), start);
            if (!NEXT_LINE_DIRECTIVE.test(comment.getText()) || !(/^[ \t]*\r?\n[ \t]*$/).test(between) || indentBefore(text, comment.getPos()) === null) {
                break;
            }
            start = comment.getPos();
        }
        anchor = { at: start, indent };
    }
    return anchor ? { ...anchor, notes } : null;
}

/**
 * The comments in a file, in order, as the compiler finds them around each of its tokens, so that none is taken from a
 * string or a template literal: those before a token on lines of their own (its leading comments), and those after a
 * token on its line (`{ // …`, `source /* … *\/.upgrades`), which the compiler counts as the trailing comments of the
 * token before them, not as the leading comments of the token after them.
 */
function commentsOf(sourceFile: SourceFile): IRange[] {
    const file = sourceFile.compilerNode;
    const text = file.getFullText();
    const comments = new Map<number, IRange>();
    const visit = (node: ts.Node) => {
        for (const comment of [...(ts.getLeadingCommentRanges(text, node.getFullStart()) ?? []), ...(ts.getTrailingCommentRanges(text, node.getEnd()) ?? [])]) {
            comments.set(comment.pos, { start: comment.pos, end: comment.end });
        }
        // a JSDoc comment is a node of its own, whose parts are inside the comment
        node.getChildren(file).filter((child) => !ts.isJSDoc(child))
            .forEach(visit);
    };
    visit(file);
    return [...comments.values()].sort((a, b) => a.start - b.start);
}

/** How the file imports a module of the server, given by its path under `server/`. */
function moduleFor(sourceFile: SourceFile, target: string): string {
    const filePath = sourceFile.getFilePath();
    const serverRoot = filePath.slice(0, filePath.lastIndexOf('/server/') + '/server'.length);
    const relative = path.posix.relative(sourceFile.getDirectoryPath(), `${serverRoot}/${target}`);
    return relative.startsWith('.') ? relative : `./${relative}`;
}

export function planFile(analysis: IFileAnalysis): IFilePlan {
    const sourceFile = analysis.sourceFile;
    const cardClass = sourceFile.getClasses().find((declaration) => declaration.isDefaultExport());
    const methods = planMethods(cardClass);
    const legacyReads = analysis.otherLiveReads.filter((read) => read.kind === NoteKind.LegacyLki).map((read) => range(read.node));

    // each read's group: the function it is grouped in, and the receiver
    const groupKeys = new Map(analysis.reads.map((read) => {
        const groupFunction = localOwnerOf(read, legacyReads)?.owner ?? read.enclosingFunction;
        return [read, `${groupFunction ? groupFunction.getStart() : 0}|${read.receiverText}`];
    }));

    // A card-valued member goes through the view only where every card-valued member read on the same receiver in
    // the same function does: one used as a card keeps that receiver's card, and the guards that narrow it, live.
    const liveCardValuedGroups = new Set(analysis.reads.filter((read) => read.view === 'cardValued').map((read) => groupKeys.get(read)));

    const dereferenced = new Map<string, boolean>();
    const dereferencedIn = (owner: FunctionLike, receiverText: string) => {
        const key = `${owner.getStart()}|${receiverText}`;
        if (!dereferenced.has(key)) {
            dereferenced.set(key, dereferencesOnEveryPath(owner, receiverText));
        }
        return dereferenced.get(key);
    };

    const reads: IReadPlan[] = [];
    const sources: ICardRead[] = [];
    analysis.reads.forEach((read) => {
        if (read.view === 'cardValued') {
            return;
        }
        const groupKey = groupKeys.get(read);
        if (read.cardValued && liveCardValuedGroups.has(groupKey)) {
            return;
        }
        const known = cardMembers.get(read.member);
        const parent = read.node.getParent();
        const call = read.called && Node.isCallExpression(parent) ? range(parent) : null;
        const callArgs = read.called && Node.isCallExpression(parent) ? argumentsOf(parent) : null;
        const optionalTest = optionalTestOf(outermostOf(read));
        const local = localOwnerOf(read, legacyReads);
        const method = read.node.getFirstAncestor((ancestor) => Node.isMethodDeclaration(ancestor) && ancestor.getParent() === cardClass) as MethodDeclaration | undefined;

        reads.push({
            id: reads.length,
            member: read.member,
            viewName: known?.viewName ?? read.member,
            cardValued: read.cardValued,
            dependents: [],
            noteAnchor: noteAnchorOf(read.node),
            inPlayGuard: read.member === 'isInPlay',
            calledOnView: known?.calledOnView ?? false,
            view: read.view,
            access: range(read.node),
            call,
            callArgs,
            receiver: range(read.node.getExpression()),
            receiverText: read.receiverText,
            receiverKind: read.receiverKind,
            getterArgument: range(getterArgumentOf(read.node.getExpression())),
            getterArgumentText: getterArgumentOf(read.node.getExpression()).getText(),
            finalArgument: range(insideCasts(read.node.getExpression())),
            optionalTest: optionalTest ? range(optionalTest) : null,
            groupKey,
            localOwner: local
                ? {
                    ...range(local.owner),
                    body: range(local.owner.getBody()),
                    returned: range(unparenthesized(local.owner.getBody())),
                    arrowEnd: Node.isArrowFunction(local.owner) ? local.owner.getEqualsGreaterThan().getEnd() : null,
                    bodyIsBlock: Node.isBlock(local.owner.getBody()),
                    mayBeMissing: local.mayBeMissing,
                    dereferenced: dereferencedIn(local.owner, read.receiverText)
                }
                : null,
            localBase: local ? local.base : null,
            methodKey: method ? methodKeyOf(method) : null,
            cardStatesInScope: read.cardStatesInScope,
            optional: optionalOf(read),
            booleanContext: isBooleanContext(read),
            comparison: comparisonOf(read)
        });
        sources.push(read);
    });

    // what reads each card-valued read's value: through it, or as a callback's element
    for (const [index, read] of reads.entries()) {
        if (!read.cardValued) {
            continue;
        }
        const elements = sources[index].elementParameters;
        const declarationOf = (other: ICardRead) => other.node.getExpression().getSymbol()
            ?.getDeclarations()[0];
        const dependents = reads.filter((other, otherIndex) => other !== read && (
            (other.receiver.start <= read.access.start && read.access.end <= other.receiver.end) ||
            elements.some((element) => declarationOf(sources[otherIndex]) === element)
        )).map((other) => other.id);
        reads[index] = { ...read, dependents };
    }

    // the card-valued members of each live group whose values go through the getter, which stay live with it
    const companions = new Map<string, number>();
    for (const read of analysis.reads) {
        const groupKey = groupKeys.get(read);
        if (read.cardValued && liveCardValuedGroups.has(groupKey) && (read.view !== 'cardValued' || read.valueUse?.use === CardValuedUse.Getter)) {
            companions.set(groupKey, (companions.get(groupKey) ?? 0) + 1);
        }
    }
    // what the last `?.` tests: in the read itself, or in what holds the legacy last-known information read off it
    const liveRead = (read: { node: PropertyAccessExpression; member: string; called: boolean }, tested: Node = read.node) => {
        const parent = read.node.getParent();
        const optionalTest = optionalTestOf(read.called && Node.isCallExpression(parent) && tested === read.node ? parent : tested);
        return {
            member: read.member,
            read: range(read.node),
            called: read.called,
            callArgs: read.called && Node.isCallExpression(parent) ? argumentsOf(parent) : null,
            value: range(outsideCasts(read.node)),
            receiver: range(read.node.getExpression()),
            finalArgument: range(insideCasts(read.node.getExpression())),
            optionalTest: optionalTest ? range(optionalTest) : null,
            noteAnchor: noteAnchorOf(read.node)
        };
    };
    const cardIds = new Set<Node>(analysis.otherLiveReads.filter((read) => read.kind === NoteKind.InPlayId).map((read) => read.node));
    const liveReads: ILiveReadPlan[] = [
        ...analysis.reads.flatMap((read): ILiveReadPlan[] => (read.valueUse
            ? [{
                ...liveRead(read),
                kind: NoteKind.CardValued,
                use: read.valueUse.use,
                cards: read.valueUse.cards,
                system: read.valueUse.system,
                value: read.valueUse.usedAs,
                groupKey: groupKeys.get(read),
                companions: companions.get(groupKeys.get(read)) ?? 0,
                receiverKind: read.receiverKind
            }]
            : [])),
        ...analysis.otherLiveReads.map((read): ILiveReadPlan => {
            switch (read.kind) {
                case NoteKind.MissingMember:
                    return { ...liveRead(read), kind: read.kind, reason: read.reason };
                case NoteKind.LegacyLki:
                    return { ...liveRead(read, read.holding ?? read.node), kind: read.kind, legacy: legacyHoldingOf(read) };
                default:
                    return { ...liveRead(read), kind: read.kind, use: inPlayIdUseOf(read.node, cardIds) };
            }
        })
    ].sort((a, b) => a.read.start - b.read.start);

    const imports = sourceFile.getImportDeclarations();
    const importsName = (module: string, name: string) => imports.some((declaration) => declaration.getModuleSpecifierValue().endsWith(module) &&
      declaration.getNamedImports().some((named) => named.getName() === name && !named.getAliasNode()));
    const usedNames = new Set(sourceFile.getDescendantsOfKind(SyntaxKind.Identifier).map((identifier) => identifier.getText()));
    return {
        path: sourceFile.getFilePath(),
        reads,
        liveReads,
        methods,
        importInsertAt: imports.length > 0 ? imports[imports.length - 1].getEnd() : 0,
        hasCardStateGetterImport: importsName('lki/CardStateGetter', 'ICardStateGetter'),
        cardStateGetterModule: moduleFor(sourceFile, 'game/core/lki/CardStateGetter'),
        usedNames,
        comments: commentsOf(sourceFile),
        callbackArguments: callbackArgumentsOf(sourceFile),
        cardValuedAccesses: cardValuedAccessesOf(sourceFile),
        finalViews: finalViewsOf(sourceFile)
    };
}

/** A local's name says its card, then its moment: `cardCurrent`, `sourceCardLki` … with a number only if the name is taken. */
export function localName(view: ViewKind, base: string, isTaken: (name: string) => boolean): string {
    const stem = `${uncapitalize(base)}${view === ViewKind.Current ? 'Current' : 'Lki'}`;
    if (!isTaken(stem)) {
        return stem;
    }
    for (let n = 2; ; n++) {
        if (!isTaken(`${stem}${n}`)) {
            return `${stem}${n}`;
        }
    }
}

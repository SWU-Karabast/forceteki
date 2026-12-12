/**
 * Turns the typed analysis of a file into plain data keyed by position in the original text: what each read is,
 * which group it belongs to, and how `cardStates` reaches it. Rendering works from this and an untyped parse, so
 * the type-check loop can re-render from the original text as often as it needs.
 */

import * as path from 'path';
import { Node, SyntaxKind } from 'ts-morph';
import type { ClassDeclaration, MethodDeclaration, ParameterDeclaration, SourceFile } from 'ts-morph';
import type { FunctionLike, ICardRead, IFileAnalysis, ReceiverKind } from './analysis';
import { isCardType } from './analysis';
import { cardMembers, selectorCallbacks, ViewKind } from './cardMembers';
import { NOTE_MARKER } from './notes';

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

/** A parameter typed `any`, explicitly or by its context (`(card) => …` over an untyped array), that a read is on. */
export interface IUntypedParameter {
    readonly name: IRange;

    /** The `any` annotation, if it has one. */
    readonly type: IRange | null;

    /** Whether the parameter is in parentheses already: an arrow's single parameter can be written without. */
    readonly parenthesized: boolean;

    /** Each use of it in its function: typing it `Card` is safe once every one is the receiver of a rewritten read. */
    readonly references: readonly IRange[];
}

/** Where a note goes: before the statement or property that holds the read it is about. */
export interface INoteAnchor {
    readonly at: number;
    readonly indent: string;

    /**
     * The migration notes already on that statement or property and on those around it, from an earlier run. A read
     * one of them quotes is noted already, though the rewrite may have moved it since (into the `return` of a body
     * that was an expression).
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
     * An in-play guard: `isInPlay()`, or `isAttached()` on a card that can only be an upgrade, which answers as
     * `isInPlay()` does for one. Where the same group reads in-play members from the last-known view, it guards them,
     * so it becomes that view's `wasInPlay()` (plan, step 3.2). Decided when rendering, from the reads rewritten.
     */
    readonly inPlayGuard: boolean;

    /** The `any` parameter the read is on, keyed as in {@link IFilePlan.untypedParameters}. */
    readonly untypedParameter: string | null;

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
    readonly methods: Map<string, IMethodPlan>;

    /** Where a new import goes: the end of the last import declaration, or 0. */
    readonly importInsertAt: number;
    readonly hasCardStateGetterImport: boolean;
    readonly cardStateGetterModule: string;

    /** The `any` parameters reads are on, by the parameter's start. */
    readonly untypedParameters: ReadonlyMap<string, IUntypedParameter>;

    /** Whether the file imports `Card`, where it would import it from, and whether the name is free to import. */
    readonly hasCardImport: boolean;
    readonly cardModule: string;
    readonly cardNameFree: boolean;

    /** Identifiers already used in the file, so new locals do not collide with them. */
    readonly usedNames: ReadonlySet<string>;
}

const range = (node: Node): IRange => ({ start: node.getStart(), end: node.getEnd() });

function methodKeyOf(method: MethodDeclaration): string {
    return `${method.getName()}@${method.getStart()}`;
}

function capitalize(text: string): string {
    return text.charAt(0).toUpperCase() + text.slice(1);
}

function uncapitalize(text: string): string {
    return text.charAt(0).toLowerCase() + text.slice(1);
}

/** The expression inside any parentheses around it. */
function unparenthesized(node: Node): Node {
    let inner = node;
    while (Node.isParenthesizedExpression(inner)) {
        inner = inner.getExpression();
    }
    return inner;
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
 * `this.getTarget(context)`, is written inline.
 */
function localOwnerOf(read: ICardRead): { owner: FunctionLike; base: string; mayBeMissing: boolean } | null {
    const receiver = read.node.getExpression();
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

/**
 * The parameter a read is on, when the parameter is typed `any` (by an annotation or by its context) and a `Card`
 * annotation could take its place: a plain parameter of a callback, not a method's, whose callers the codemod does
 * not see.
 */
function untypedParameterOf(read: ICardRead): ParameterDeclaration | null {
    const receiver = read.node.getExpression();
    if (read.receiverTyping !== 'untyped' || !Node.isIdentifier(receiver)) {
        return null;
    }
    const declaration = receiver.getSymbol()?.getDeclarations()[0];
    if (!declaration || !Node.isParameterDeclaration(declaration) || declaration.isRestParameter() || declaration.hasInitializer() ||
      declaration.hasQuestionToken() || !Node.isIdentifier(declaration.getNameNode())) {
        return null;
    }
    const fn = declaration.getParent();
    const typeNode = declaration.getTypeNode();
    if ((!Node.isArrowFunction(fn) && !Node.isFunctionExpression(fn)) || (typeNode && typeNode.getKind() !== SyntaxKind.AnyKeyword)) {
        return null;
    }
    return declaration;
}

function describeUntypedParameter(declaration: ParameterDeclaration): IUntypedParameter {
    const fn = declaration.getParent() as FunctionLike;
    const nameNode = declaration.getNameNode();
    const typeNode = declaration.getTypeNode();
    const references = fn.getDescendantsOfKind(SyntaxKind.Identifier)
        .filter((identifier) => identifier !== nameNode && identifier.getText() === nameNode.getText() &&
          identifier.getSymbol()?.getDeclarations()[0] === declaration)
        .map(range);
    return {
        name: range(nameNode),
        type: typeNode ? range(typeNode) : null,
        parenthesized: !!fn.getFirstChildByKind(SyntaxKind.OpenParenToken),
        references
    };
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
 * The statement or object property that holds a node and starts its own line, for a note above it. Never an
 * expression: a comment there could follow a `return` and end it.
 */
function noteAnchorOf(node: Node): INoteAnchor | null {
    const text = node.getSourceFile().getFullText();
    const notes: string[] = [];
    let anchor: { at: number; indent: string } | null = null;
    for (let at = node.getParent(); at; at = at.getParent()) {
        if (!Node.isPropertyAssignment(at) && !Node.isStatement(at)) {
            continue;
        }
        const comments = at.getLeadingCommentRanges().map((comment) => comment.getText());
        if (comments.some((comment) => comment.includes(NOTE_MARKER))) {
            notes.push(comments.join('\n'));
        }
        const start = at.getStart();
        const indent = text.slice(text.lastIndexOf('\n', start - 1) + 1, start);
        if (!anchor && (/^[ \t]*$/).test(indent)) {
            anchor = { at: start, indent };
        }
    }
    return anchor ? { ...anchor, notes } : null;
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

    const groupKeyOf = (read: ICardRead) => {
        const groupFunction = localOwnerOf(read)?.owner ?? read.enclosingFunction;
        return `${groupFunction ? groupFunction.getStart() : 0}|${read.receiverText}`;
    };

    // A card-valued member goes through the view only where every card-valued member read on the same receiver in
    // the same function does: one used as a card keeps that receiver's card, and the guards that narrow it, live.
    const liveCardValuedGroups = new Set(analysis.reads.filter((read) => read.view === 'cardValued').map(groupKeyOf));

    const dereferenced = new Map<string, boolean>();
    const dereferencedIn = (owner: FunctionLike, receiverText: string) => {
        const key = `${owner.getStart()}|${receiverText}`;
        if (!dereferenced.has(key)) {
            dereferenced.set(key, dereferencesOnEveryPath(owner, receiverText));
        }
        return dereferenced.get(key);
    };
    const untypedParameters = new Map<string, IUntypedParameter>();

    const reads: IReadPlan[] = [];
    const sources: ICardRead[] = [];
    analysis.reads.forEach((read) => {
        if (read.view === 'cardValued') {
            return;
        }
        const groupKey = groupKeyOf(read);
        if (read.cardValued && liveCardValuedGroups.has(groupKey)) {
            return;
        }
        const known = cardMembers.get(read.member);
        const parent = read.node.getParent();
        const call = read.called && Node.isCallExpression(parent) ? range(parent) : null;
        const callArgs = read.called && Node.isCallExpression(parent)
            ? { start: parent.getFirstChildByKindOrThrow(SyntaxKind.OpenParenToken).getEnd(), end: parent.getLastChildByKindOrThrow(SyntaxKind.CloseParenToken).getStart() }
            : null;
        const local = localOwnerOf(read);
        const method = read.node.getFirstAncestor((ancestor) => Node.isMethodDeclaration(ancestor) && ancestor.getParent() === cardClass) as MethodDeclaration | undefined;
        const untypedParameter = untypedParameterOf(read);
        const parameterKey = untypedParameter ? `${untypedParameter.getStart()}` : null;
        if (untypedParameter && !untypedParameters.has(parameterKey)) {
            untypedParameters.set(parameterKey, describeUntypedParameter(untypedParameter));
        }

        reads.push({
            id: reads.length,
            member: read.member,
            viewName: known?.viewName ?? read.member,
            cardValued: read.cardValued,
            dependents: [],
            noteAnchor: noteAnchorOf(read.node),
            inPlayGuard: read.member === 'isInPlay' || (read.member === 'isAttached' && read.receiverKind === 'upgrade'),
            untypedParameter: parameterKey,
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

    const imports = sourceFile.getImportDeclarations();
    const importsName = (module: string, name: string) => imports.some((declaration) => declaration.getModuleSpecifierValue().endsWith(module) &&
      declaration.getNamedImports().some((named) => named.getName() === name && !named.getAliasNode()));
    const usedNames = new Set(sourceFile.getDescendantsOfKind(SyntaxKind.Identifier).map((identifier) => identifier.getText()));
    const hasCardImport = importsName('core/card/Card', 'Card');
    return {
        path: sourceFile.getFilePath(),
        reads,
        methods,
        importInsertAt: imports.length > 0 ? imports[imports.length - 1].getEnd() : 0,
        hasCardStateGetterImport: importsName('lki/CardStateGetter', 'ICardStateGetter'),
        cardStateGetterModule: moduleFor(sourceFile, 'game/core/lki/CardStateGetter'),
        untypedParameters,
        hasCardImport,
        cardModule: moduleFor(sourceFile, 'game/core/card/Card'),
        cardNameFree: hasCardImport || !usedNames.has('Card'),
        usedNames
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

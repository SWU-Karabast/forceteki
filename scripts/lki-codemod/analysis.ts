/**
 * Finds every read of a card in card code, and decides for each one which view it goes to (D-37, D-38).
 * Changes nothing; the transformation and the report both start from this.
 */

import { Node, SyntaxKind } from 'ts-morph';
import type { ArrowFunction, FunctionDeclaration, FunctionExpression, MethodDeclaration, ParameterDeclaration, PropertyAccessExpression, SourceFile, Type } from 'ts-morph';
import { cardArrayMembers, cardMembers, cardValuedMembers, selectorCallbacks, ViewKind } from './cardMembers';

export type FunctionLike = ArrowFunction | FunctionExpression | FunctionDeclaration | MethodDeclaration;

/** Why a card file is not swept. */
export enum SkipReason {
    OptedIn = 'opted in: already reads through the getter, migrated by hand',
    DelayedEffect = 'creates a delayed effect, which spans an action boundary (SC-20): migrated by hand in phase 4',
    NotACard = 'not a card implementation'
}

/** How a card that a read is on was reached. */
export enum CandidateKind {

    /** The first parameter of one of the eight selector callbacks, or an element of a multi-select's selection. */
    Selector = 'selector',

    /** A card that card code takes from a zone itself (F2): a zone helper's `condition`, or a callback over a zone's cards. */
    ZoneFilter = 'zone filter'
}

export interface ICardRead {
    readonly node: PropertyAccessExpression;
    readonly member: string;
    readonly receiverText: string;

    /** `typed`: the compiler knows the receiver is a card. `untyped`: an `any` receiver from the fixed set (plan, step 3.2). */
    readonly receiverTyping: 'typed' | 'untyped';

    /**
     * What the original code's type, at the read and after its own guards, says the card is. A read the original
     * code made on a unit, an upgrade or a base would throw on any other card, so an assertion to that kind keeps
     * its behavior.
     */
    readonly receiverKind: ReceiverKind;
    readonly called: boolean;

    /**
     * Whether the member's value is a card or cards (`parentCard`, `upgrades`, …). On the views it is a reference, so
     * one is read through the view only when its value is only read in turn ({@link readThroughUse}); otherwise its
     * view is `cardValued`.
     */
    readonly cardValued: boolean;

    /**
     * For a card-valued member read through the view: the parameters of the `some`, `every` or `filter` callbacks
     * over it, which become references with it.
     */
    readonly elementParameters: readonly ParameterDeclaration[];

    /** `cardValued`: a member whose value is a card, used as a card, so left on the live card (plan, step 3.2, F7). */
    readonly view: ViewKind | 'cardValued';
    readonly candidate: CandidateKind | null;
    readonly enclosingFunction: FunctionLike | null;

    /** The class method the read is in: `setupCardAbilities`, a helper, `setupStateWatchers`, … `null` outside any method. */
    readonly enclosingMethod: string | null;
    readonly cardStatesInScope: boolean;
}

export interface IFileAnalysis {
    readonly sourceFile: SourceFile;
    readonly skipped: SkipReason | null;
    readonly reads: ICardRead[];
}

const ZONE_SOURCE_CALLS = new Set(['getArenaUnits', 'getArenaCards', 'getCardsInZone', 'getTopCardsOfDeck']);

/** Zone helpers whose filter takes a `condition`, by name: the same pattern as the `lki-read-candidates-now` lint rule. */
const ZONE_HELPER = /^(?:get|hasSome|count)\w*(?:Card|Unit|Upgrade)s?$/;
const ZONE_SOURCE_PROPERTIES = new Set(['cards', 'hand', 'discard', 'resources', 'deck']);
const ARRAY_CALLBACK_METHODS = new Set(['filter', 'some', 'every', 'find', 'findIndex', 'findLast', 'map', 'forEach', 'flatMap', 'reduce', 'sort']);
const DELAYED_EFFECT_CALLS = ['delayedCardEffect(', 'delayedPlayerEffect(', 'whenSourceLeavesPlayDelayedCardEffect('];

/** `any` receivers the codemod still treats as cards: the fixed set from the phase-0 survey (plan, step 3.2). */
const UNTYPED_RECEIVER = /^(?:\w*[cC]ontext\.target|(?:\w*[cC]ontext\.)?event\.card|card|unit|upgrade|attacker)$/;

export function isCardType(type: Type): boolean {
    return !!type.getProperty('internalName') && !!type.getProperty('isUnit') && !!type.getProperty('zoneName');
}

export type ReceiverKind = 'unit' | 'upgrade' | 'base' | 'card';

/**
 * What a card type says the card is, from the type's name after the code's own guards narrowed it (`IUnitCard`,
 * `IUpgradeCard`, `IBaseCard`, or the card's class). Members are no guide: a pilot's types carry both a unit's and an
 * upgrade's.
 */
export function receiverKindOf(type: Type): ReceiverKind {
    let parts: Type[] = [type];
    if (type.isUnion()) {
        parts = type.getUnionTypes();
    } else if (type.isIntersection()) {
        parts = type.getIntersectionTypes();
    }
    const names = parts.map((part) => part.getSymbol()?.getName() ?? part.getText());
    const all = (pattern: RegExp) => names.length > 0 && names.every((name) => pattern.test(name));
    if (all(/Upgrade/) && !names.some((name) => (/Unit(?!Upgrade)/).test(name))) {
        return 'upgrade';
    }
    if (all(/Unit/) && !names.some((name) => (/Upgrade/).test(name))) {
        return 'unit';
    }
    if (all(/Base/)) {
        return 'base';
    }
    return 'card';
}

export function skipReasonFor(sourceFile: SourceFile): SkipReason | null {
    const text = sourceFile.getFullText();
    if (!(/export default class \w+/).test(text)) {
        return SkipReason.NotACard;
    }
    if ((/usesLkiRegistry\s*=\s*true/).test(text)) {
        return SkipReason.OptedIn;
    }
    if (DELAYED_EFFECT_CALLS.some((call) => text.includes(call))) {
        return SkipReason.DelayedEffect;
    }
    return null;
}

function enclosingFunctionOf(node: Node): FunctionLike | null {
    return node.getFirstAncestor((ancestor) => Node.isArrowFunction(ancestor) || Node.isFunctionExpression(ancestor) ||
      Node.isFunctionDeclaration(ancestor) || Node.isMethodDeclaration(ancestor)) as FunctionLike | undefined ?? null;
}

function enclosingMethodName(node: Node): string | null {
    const method = node.getFirstAncestorByKind(SyntaxKind.MethodDeclaration);
    if (method) {
        return method.getName();
    }
    return node.getFirstAncestorByKind(SyntaxKind.Constructor) ? 'constructor' : null;
}

/** Whether an identifier named `cardStates` is a parameter of, or declared in, any function around the node. */
function cardStatesInScopeAt(node: Node): boolean {
    for (let fn = enclosingFunctionOf(node); fn; fn = enclosingFunctionOf(fn)) {
        if (fn.getParameters().some((parameter) => parameter.getName() === 'cardStates')) {
            return true;
        }
        const body = fn.getBody();
        if (body && body.getDescendantsOfKind(SyntaxKind.VariableDeclaration).some((declaration) => declaration.getName() === 'cardStates')) {
            return true;
        }
    }
    return false;
}

function isZoneSource(expression: Node): boolean {
    if (Node.isCallExpression(expression)) {
        const callee = expression.getExpression();
        return Node.isPropertyAccessExpression(callee) && ZONE_SOURCE_CALLS.has(callee.getName());
    }
    return Node.isPropertyAccessExpression(expression) && ZONE_SOURCE_PROPERTIES.has(expression.getName());
}

/** If `fn` is a callback whose parameter at `index` is a candidate, which kind. */
function candidateKindOf(fn: FunctionLike, index: number): CandidateKind | null {
    const parent = fn.getParent();

    if (Node.isPropertyAssignment(parent) && parent.getInitializer() === fn) {
        const name = parent.getName();
        if (selectorCallbacks.has(name) && index === 0) {
            return CandidateKind.Selector;
        }
        if (name === 'condition' && index === 0) {
            // a zone helper's filter, by the callee's name alone as the lint rule decides it, so the two agree: an
            // untyped `context` makes the parameter `any` too
            const call = parent.getParent()?.getParent();
            const callee = call && Node.isCallExpression(call) ? call.getExpression() : null;
            if (callee && Node.isPropertyAccessExpression(callee) && ZONE_HELPER.test(callee.getName())) {
                return CandidateKind.ZoneFilter;
            }
        }
        return null;
    }

    // a callback over an array: a zone's cards, or a multi-select's selection
    if (Node.isCallExpression(parent) && parent.getArguments()[0] === fn && index === 0) {
        const callee = parent.getExpression();
        if (Node.isPropertyAccessExpression(callee) && ARRAY_CALLBACK_METHODS.has(callee.getName())) {
            const array = callee.getExpression();
            if (isZoneSource(array)) {
                return CandidateKind.ZoneFilter;
            }
            if (Node.isIdentifier(array) && isSelectionParameter(array)) {
                return CandidateKind.Selector;
            }
        }
    }
    return null;
}

/** The second parameter of a multi-select callback: the cards selected so far, every one a candidate too. */
function isSelectionParameter(identifier: Node): boolean {
    const declaration = identifier.getSymbol()?.getDeclarations()[0];
    if (!declaration || !Node.isParameterDeclaration(declaration)) {
        return false;
    }
    const fn = declaration.getParent();
    const parent = fn.getParent();
    return Node.isPropertyAssignment(parent) &&
      ['multiSelectCardCondition', 'multiSelectCondition', 'cardCondition'].includes(parent.getName()) &&
      (fn as FunctionLike).getParameters().indexOf(declaration) === 1;
}

/**
 * Whether the receiver is a parameter that is a candidate (D-38, F2): of a selector callback or zone filter, or of a
 * helper method that every call passes a candidate in that position, as a selector that hands its candidate to
 * `this.isValidTarget(card)` does.
 */
function candidateOf(receiver: Node, depth = 0): CandidateKind | null {
    if (!Node.isIdentifier(receiver) || depth > 4) {
        return null;
    }
    const declaration = receiver.getSymbol()?.getDeclarations()[0];
    if (!declaration || !Node.isParameterDeclaration(declaration)) {
        return null;
    }
    const fn = declaration.getParent() as FunctionLike;
    const index = fn.getParameters().indexOf(declaration);
    if (!Node.isMethodDeclaration(fn)) {
        return candidateKindOf(fn, index);
    }

    const cardClass = fn.getParent();
    if (!Node.isClassDeclaration(cardClass)) {
        return null;
    }
    const calls = cardClass.getDescendantsOfKind(SyntaxKind.CallExpression).filter((call) => {
        const callee = call.getExpression();
        return Node.isPropertyAccessExpression(callee) && callee.getName() === fn.getName() &&
          callee.getExpression().getKind() === SyntaxKind.ThisKeyword;
    });
    if (calls.length === 0) {
        return null;
    }
    const kinds = calls.map((call) => {
        const argument = call.getArguments()[index];
        return argument ? candidateOf(argument, depth + 1) : null;
    });
    return kinds.every((kind) => kind !== null) ? kinds[0] : null;
}

const EQUALITY = new Set([SyntaxKind.EqualsEqualsToken, SyntaxKind.ExclamationEqualsToken, SyntaxKind.EqualsEqualsEqualsToken,
    SyntaxKind.ExclamationEqualsEqualsToken]);

/** Whether an expression reads a member that the views expose, so it can read a reference through the getter. */
function readsAViewMember(access: Node): boolean {
    return Node.isPropertyAccessExpression(access) && !access.hasQuestionDotToken() &&
      (cardMembers.has(access.getName()) || (cardValuedMembers.has(access.getName()) && readThroughUse(access) !== null));
}

/**
 * Whether a card-valued member's value (`card.parentCard`, `card.upgrades`) is only read in turn, so that the
 * reference the view gives can take the card's place. Returns the parameters of the callbacks over it, whose reads
 * then read references, or `null` when the value is used as a card: compared with one, handed to a system or a
 * function, kept, or returned. The lint rule `forceteki/lki-read-candidates-now` follows the same definition.
 *
 * Read in turn: `x.parentCard.title`, `x.upgrades.length`, `x.upgrades.some((u) => u.isShield())` (and `every`),
 * `x.upgrades.filter(…).length`, a comparison with `null` or `undefined`, `!x.parentCard`, and a card-valued member of
 * it read in turn.
 */
export function readThroughUse(access: PropertyAccessExpression): readonly ParameterDeclaration[] | null {
    if (access.hasQuestionDotToken()) {
        return null;
    }
    const isArray = cardArrayMembers.has(access.getName());
    const parent = access.getParent();

    if (Node.isPropertyAccessExpression(parent) && parent.getExpression() === access) {
        if (parent.hasQuestionDotToken()) {
            return null;
        }
        const name = parent.getName();
        if (!isArray && cardMembers.has(name)) {
            return isCardType(access.getType()) ? [] : null;
        }
        if (!isArray && cardValuedMembers.has(name)) {
            return readThroughUse(parent) === null ? null : [];
        }
        if (isArray && name === 'length') {
            return [];
        }
        if (isArray && (name === 'some' || name === 'every' || name === 'filter')) {
            const call = parent.getParent();
            if (!Node.isCallExpression(call) || call.getExpression() !== parent || call.getArguments().length !== 1) {
                return null;
            }
            // `filter` gives cards back: only its count is a read
            const after = call.getParent();
            if (name === 'filter' && !(Node.isPropertyAccessExpression(after) && after.getExpression() === call && after.getName() === 'length')) {
                return null;
            }
            const callback = call.getArguments()[0];
            if (!Node.isArrowFunction(callback) && !Node.isFunctionExpression(callback)) {
                return null;
            }
            const parameters = callback.getParameters();
            const element = parameters[0];
            if (parameters.length !== 1 || element.getTypeNode() || !Node.isIdentifier(element.getNameNode()) || !isCardType(element.getType())) {
                return null;
            }
            const uses = callback.getDescendantsOfKind(SyntaxKind.Identifier).filter((identifier) =>
                identifier !== element.getNameNode() && identifier.getSymbol()?.getDeclarations()[0] === element);
            return uses.every((use) => readsAViewMember(use.getParent()) && (use.getParent() as PropertyAccessExpression).getExpression() === use)
                ? [element]
                : null;
        }
        return null;
    }

    if (Node.isBinaryExpression(parent) && EQUALITY.has(parent.getOperatorToken().getKind())) {
        const other = parent.getLeft() === access ? parent.getRight() : parent.getLeft();
        return other.getKind() === SyntaxKind.NullKeyword || (Node.isIdentifier(other) && other.getText() === 'undefined') ? [] : null;
    }
    if (Node.isPrefixUnaryExpression(parent) && parent.getOperatorToken() === SyntaxKind.ExclamationToken) {
        return [];
    }
    return null;
}

/** An assignment to the member, `++` or `--` on it, or `delete`: not a read. */
function isWrite(node: PropertyAccessExpression): boolean {
    const parent = node.getParent();
    if (Node.isBinaryExpression(parent) && parent.getLeft() === node) {
        const kind = parent.getOperatorToken().getKind();
        return kind >= SyntaxKind.FirstAssignment && kind <= SyntaxKind.LastAssignment;
    }
    if (Node.isPrefixUnaryExpression(parent) || Node.isPostfixUnaryExpression(parent)) {
        const operator = parent.getOperatorToken();
        return operator === SyntaxKind.PlusPlusToken || operator === SyntaxKind.MinusMinusToken;
    }
    return Node.isDeleteExpression(parent);
}

export function analyzeFile(sourceFile: SourceFile): IFileAnalysis {
    const skipped = skipReasonFor(sourceFile);
    if (skipped) {
        return { sourceFile, skipped, reads: [] };
    }

    const reads: ICardRead[] = [];
    for (const node of sourceFile.getDescendantsOfKind(SyntaxKind.PropertyAccessExpression)) {
        const member = node.getName();
        const known = cardMembers.get(member);
        if (!known && !cardValuedMembers.has(member)) {
            continue;
        }

        const receiver = node.getExpression();
        const receiverType = receiver.getType();
        let receiverTyping: 'typed' | 'untyped';
        let candidate: CandidateKind | null;
        if (receiverType.isAny()) {
            // an untyped candidate is a card all the same: the callback is over a zone's cards, or is a selector's
            candidate = candidateOf(receiver);
            if (!candidate && !UNTYPED_RECEIVER.test(receiver.getText())) {
                continue;
            }
            receiverTyping = 'untyped';
        } else if (isCardType(receiverType)) {
            receiverTyping = 'typed';
            candidate = candidateOf(receiver);
        } else {
            continue;
        }

        if (isWrite(node)) {
            continue;
        }

        const parent = node.getParent();
        const called = Node.isCallExpression(parent) && parent.getExpression() === node;

        // a card-valued member is read through the view when its value is only read in turn (its reference then
        // goes to the getter); otherwise it stays on the live card
        const elementParameters = known ? [] : readThroughUse(node);
        let view: ViewKind | 'cardValued';
        if (elementParameters === null) {
            view = 'cardValued';
        } else if (candidate || known?.presence) {
            view = ViewKind.Current;
        } else {
            view = ViewKind.LastKnown;
        }

        reads.push({
            node,
            member,
            receiverText: receiver.getText(),
            receiverTyping,
            receiverKind: receiverTyping === 'untyped' ? 'card' : receiverKindOf(receiverType),
            called,
            cardValued: !known,
            elementParameters: elementParameters ?? [],
            view,
            candidate,
            enclosingFunction: enclosingFunctionOf(node),
            enclosingMethod: enclosingMethodName(node),
            cardStatesInScope: cardStatesInScopeAt(node)
        });
    }

    return { sourceFile, skipped: null, reads };
}

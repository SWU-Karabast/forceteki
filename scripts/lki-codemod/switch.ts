/**
 * The switch mode (`--switch`, D-38): rewrites card code for the change that hands each selector callback a current
 * view of its candidate in place of the card. That change runs it once over every set; the sweep does not. Like the
 * sweep's rendering it writes text edits over the original (`applyEdits`), and what it cannot rewrite safely it lists
 * for a hand fix rather than guessing. In each selector callback (the nine in `cardMembers.ts`), on its candidate:
 *
 * - the parameter is named for the view (`card` becomes `cardCurrent`) and loses its annotation and casts;
 * - `card !== context.source`, as the whole or the first condition of a callback whose props take `excludeSource`
 *   (a target resolver's `cardCondition`, a constant ability's `matchTarget`, an attack's `attackerCondition`),
 *   becomes `excludeSource: true`;
 * - `===` and `!==` become `is()`, and `includes`, `indexOf` and a `Set`'s `has` become `isOneOf()`;
 * - the renamed accessors become the view's members: `getPower()` becomes `power`;
 * - questions about the card it is attached to, or the cards attached to it, become the view's own (`isAttachedTo()`,
 *   `isAttachedToBase()`, `parentCardController`, `hasUpgrade()`, `hasUpgradeWithTrait()`), and any other read of
 *   one of those cards, a reference on the view, goes through `cardStates.getLastKnownProperties(…)` where the view it
 *   gives has the member without a guard (a presence read through `getCurrentProperties(…)`, after `asSameCopy()`
 *   where the reference's view lacks it);
 * - the lists of its abilities become `hasWhenDefeatedAbility()`, `hasWhenPlayedAbility()` and `!hasAnyAbility()`;
 * - handed to a call that takes a reference (a watcher's query, `canAttach`), it is handed its `ref`, which is also
 *   what `cardStates.getIdentity(card)` gives.
 *
 * An upgrade's attach condition is asked about a card too, `context.attachTarget`, and gets the same rewrites but the
 * first two: a property keeps its name, and the condition takes no `excludeSource`.
 */

import * as path from 'path';
import { Node, SyntaxKind } from 'ts-morph';
import type { ArrowFunction, BinaryExpression, CallExpression, FunctionExpression, Identifier, MethodDeclaration, ParameterDeclaration, Project,
    PropertyAccessExpression, PropertyAssignment, SourceFile, Type } from 'ts-morph';
import { cardStatesInScopeAt, isAttachConditionContext, isCardType, SkipReason, skipReasonFor } from './analysis';
import { arrayCallbackElements, cardMembers, selectorCallbacks } from './cardMembers';
import { messageOf } from './check';
import type { IFilePlan, IRange } from './plan';
import { planFile, SETUP_METHODS } from './plan';
import type { IEdit } from './render';
import { applyEdits, cardStatesParameterEdits, threadableMethods } from './render';

/** What the switch rewrote, counted for the report. */
export enum SwitchRewrite {
    Renamed = 'named the candidate for the view (`cardCurrent`)',
    Annotation = 'dropped the candidate\'s annotation',
    Cast = 'dropped a cast of the candidate',
    ExcludeSource = 'moved `x !== context.source` to `excludeSource`',
    ContextParameter = 'dropped a context parameter left unused',
    Is = '`===` and `!==` to `is()`',
    IsOneOf = '`includes`, `indexOf` and `Set.has` to `isOneOf()`',
    Accessor = 'renamed accessors to the view\'s members (`getPower()` to `power`)',
    Attachment = 'questions about the parent card to `isAttachedTo()`, `isAttachedToBase()` and `parentCardController`',
    Upgrades = 'questions about the upgrades to `hasUpgrade()` and `hasUpgradeWithTrait()`',
    ReadThrough = 'reads of a related card through `cardStates.getLastKnownProperties(…)`',
    Abilities = 'ability lists to `hasWhenDefeatedAbility()`, `hasWhenPlayedAbility()` and `!hasAnyAbility()`',
    Ref = 'the candidate handed on as its `ref`',
    CardStatesAdded = 'brought `cardStates` into scope',
    CardStatesRemoved = 'removed a `cardStates` parameter the switch left unused'
}

/** Something the switch leaves for a hand fix. */
export interface ISwitchNote {
    readonly line: number;
    readonly code: string;
    readonly why: string;
}

export interface ISwitchResult {
    readonly sourceFile: SourceFile;
    readonly path: string;
    readonly original: string;
    readonly text: string;
    readonly callbacks: number;
    readonly rewrites: ReadonlyMap<SwitchRewrite, number>;
    readonly notes: readonly ISwitchNote[];
}

/** A compile error in a switched file, checked against views. */
export interface ISwitchError {
    readonly path: string;
    readonly line: number;
    readonly message: string;

    /**
     * The selector callback the error is in when the engine still hands that kind of callback a card (its
     * declaration has not switched yet), so the error is not one to fix in the card. `null` otherwise.
     */
    readonly unswitchedCallback: string | null;
}

type Callback = ArrowFunction | FunctionExpression;

/** A selector callback's candidate, or an attach condition's `attachTarget`, while its callback is switched. */
interface ICandidate {
    readonly callback: Callback;

    /** The selector callback's property and parameter; `null` for an attach condition's `attachTarget`. */
    readonly property: PropertyAssignment | null;
    readonly parameter: ParameterDeclaration | null;

    /** The name it has after the switch, or for an attach condition's, the expression that reaches it. */
    readonly name: string;
    readonly references: ReadonlySet<Node>;

    /** Ranges rewritten whole, whose references to the candidate are not looked at again. */
    readonly claimed: IRange[];
}

const ROOT = path.resolve(__dirname, '..', '..');

/** The engine file that declares the views. */
const VIEWS_FILE = path.join(ROOT, 'server', 'game', 'core', 'lki', 'CardPropertiesInterfaces.ts');

/**
 * View members that compare copies: a candidate handed to one is compared as the view it is. A card has none of them,
 * so one called on an untyped receiver is a view's.
 */
const COMPARING_MEMBERS = new Set(['is', 'isOneOf', 'isAttachedTo', 'hasUpgrade']);

/** The card state getter's calls, which take a reference as well as a card. */
const GETTERS = new Set(['getLastKnownProperties', 'getCurrentProperties']);

/** `Card`'s lists of a card's abilities, which the views answer as questions instead. */
const ABILITY_LISTS = new Set(['canRegisterTriggeredAbilities', 'getTriggeredAbilities', 'getWhenDefeatedAbilities', 'getActionAbilities',
    'getConstantAbilities']);

/** Why the rewrite of `getTriggeredAbilities().some((ability) => ability.isWhenDefeated)` is listed for review. */
const WHEN_DEFEATED_NOTE = '`getTriggeredAbilities().some((ability) => ability.isWhenDefeated)` became `hasWhenDefeatedAbility()`, which ' +
  'answers as `getWhenDefeatedAbilities()` does: they differ for a combined When Played/When Defeated ability while an effect removes ' +
  'When Defeated abilities, so check the card';

/** The equality operators, and whether each is a negation. */
const EQUALITY = new Map<SyntaxKind, boolean>([
    [SyntaxKind.EqualsEqualsEqualsToken, false], [SyntaxKind.EqualsEqualsToken, false],
    [SyntaxKind.ExclamationEqualsEqualsToken, true], [SyntaxKind.ExclamationEqualsToken, true]
]);

const REFERENCE_TYPES = new Set(['ICardReference', 'CardRef']);

/**
 * The engine's methods that take a reference in place of a card, by name, for a call on an untyped receiver whose
 * parameters the compiler does not know (`context.targets.upgrade.canAttach(card, …)`).
 */
const REFERENCE_QUERIES = new Set(['canAttach', 'cardDidAttack', 'unitHasDealtDamage', 'wasDefeatedThisPhase', 'wasHealedThisPhase',
    'wasUnitDamagedThisPhase']);

const range = (node: Node): IRange => ({ start: node.getStart(), end: node.getEnd() });
const within = (node: Node, ranges: readonly IRange[]) => ranges.some((outer) => outer.start <= node.getStart() && node.getEnd() <= outer.end);
const render = (node: Node) => (renderRange: (start: number, end: number) => string) => renderRange(node.getStart(), node.getEnd());

function unparenthesized(node: Node): Node {
    let inner = node;
    while (Node.isParenthesizedExpression(inner)) {
        inner = inner.getExpression();
    }
    return inner;
}

/** The expression inside the parentheses, casts and non-null assertions around it. */
function stripped(node: Node): Node {
    let inner = node;
    while (Node.isParenthesizedExpression(inner) || Node.isAsExpression(inner) || Node.isTypeAssertion(inner) || Node.isNonNullExpression(inner)) {
        inner = inner.getExpression();
    }
    return inner;
}

/** A reference to the candidate with the casts around it (the whole cast, parentheses and all), or the reference alone. */
function siteOf(reference: Node): Node {
    let site = reference;
    let cast = false;
    for (let parent = site.getParent(); Node.isParenthesizedExpression(parent) || Node.isAsExpression(parent) || Node.isTypeAssertion(parent) ||
      Node.isNonNullExpression(parent); parent = site.getParent()) {
        cast = cast || Node.isAsExpression(parent) || Node.isTypeAssertion(parent);
        site = parent;
    }
    return cast ? site : reference;
}

function isNullish(node: Node): boolean {
    const inner = unparenthesized(node);
    return inner.getKind() === SyntaxKind.NullKeyword || (Node.isIdentifier(inner) && inner.getText() === 'undefined');
}

function isAnd(node: Node | undefined): node is BinaryExpression {
    return Node.isBinaryExpression(node) && node.getOperatorToken().getKind() === SyntaxKind.AmpersandAmpersandToken;
}

/** The operands of a chain of `&&`, in order: `a && b && c` parses as `(a && b) && c`. */
function conjuncts(node: Node): Node[] {
    return isAnd(node) ? [...conjuncts(node.getLeft()), node.getRight()] : [node];
}

/**
 * Whether the expression around the candidate can give the candidate as its own value: a branch of `?:`, either
 * operand of `??` or `||`, or the right of `&&`. The condition of `?:` and the left of `&&` are only tested.
 */
function passesOn(parent: Node | undefined, site: Node): boolean {
    if (Node.isConditionalExpression(parent)) {
        return parent.getCondition() !== site;
    }
    if (!Node.isBinaryExpression(parent)) {
        return false;
    }
    const kind = parent.getOperatorToken().getKind();
    return kind === SyntaxKind.QuestionQuestionToken || kind === SyntaxKind.BarBarToken ||
      (kind === SyntaxKind.AmpersandAmpersandToken && parent.getRight() === site);
}

/** Whether a call registers an upgrade's attach condition, whose `context.attachTarget` is a candidate. */
function isAttachConditionCall(call: CallExpression): boolean {
    const callee = call.getExpression();
    return Node.isPropertyAccessExpression(callee) && callee.getName() === 'setAttachCondition';
}

/** The call around a member access that calls it, if any. */
function callOf(access: PropertyAccessExpression): CallExpression | null {
    const parent = access.getParent();
    return Node.isCallExpression(parent) && parent.getExpression() === access ? parent : null;
}

/** What a callback returns: its expression body, or the expression of a block that is a single `return`. */
function returnedExpression(callback: Callback): Node | null {
    const body = callback.getBody();
    if (!Node.isBlock(body)) {
        return unparenthesized(body);
    }
    const statements = body.getStatements();
    const only = statements.length === 1 ? statements[0] : null;
    const returned = Node.isReturnStatement(only) ? only.getExpression() : undefined;
    return returned ? unparenthesized(returned) : null;
}

/** A parameter's declaration from a reference to it, through a shorthand property (`{ card }`) too. */
function declarationOf(identifier: Node): Node | undefined {
    const parent = identifier.getParent();
    if (Node.isShorthandPropertyAssignment(parent) && parent.getNameNode() === identifier) {
        return parent.getValueSymbol()?.getDeclarations()[0];
    }
    return identifier.getSymbol()?.getDeclarations()[0];
}

function referencesTo(parameter: ParameterDeclaration, scope: Node): Identifier[] {
    const nameNode = parameter.getNameNode();
    const name = nameNode.getText();
    return scope.getDescendantsOfKind(SyntaxKind.Identifier)
        .filter((identifier) => identifier !== nameNode && identifier.getText() === name && declarationOf(identifier) === parameter);
}

function oneLine(text: string, max = 100): string {
    const flat = text.replace(/\s+/g, ' ').trim();
    return flat.length > max ? `${flat.slice(0, max - 1)}…` : flat;
}

function typeParts(type: Type): Type[] {
    return type.isUnion() ? type.getUnionTypes() : [type];
}

function nameOf(type: Type): string {
    return type.getAliasSymbol()?.getName() ?? type.getSymbol()?.getName() ?? type.getText();
}

/** Whether a call or member access is part of an optional chain. */
function hasOptionalChain(node: Node): boolean {
    for (let at: Node = node; Node.isPropertyAccessExpression(at) || Node.isElementAccessExpression(at) || Node.isCallExpression(at) ||
      Node.isNonNullExpression(at); at = at.getExpression()) {
        if (!Node.isNonNullExpression(at) && at.hasQuestionDotToken()) {
            return true;
        }
    }
    return false;
}

/** The types the parameter in position `index` takes, over every overload of the call. */
function parameterTypes(call: CallExpression, index: number): Type[] {
    const types: Type[] = [];
    const signatures = call.getExpression().getType()
        .getCallSignatures();
    for (const signature of signatures) {
        const parameters = signature.getParameters();
        const parameter = parameters[Math.min(index, parameters.length - 1)];
        const declaration = parameter?.getValueDeclaration();
        const rest = !!declaration && Node.isParameterDeclaration(declaration) && declaration.isRestParameter();
        if (!parameter || (index >= parameters.length && !rest)) {
            continue;
        }
        const type = parameter.getTypeAtLocation(call);
        types.push(rest && type.isArray() ? (type.getArrayElementType() ?? type) : type);
    }
    return types;
}

/**
 * Whether one of the call's overloads takes a reference in that position: a watcher's query, `canAttach`, the getter.
 * On an untyped receiver, whether it is one of {@link REFERENCE_QUERIES}, which take one first.
 */
function takesReference(call: CallExpression, index: number): boolean {
    const callee = call.getExpression();
    if (index === 0 && Node.isPropertyAccessExpression(callee) && callee.getExpression().getType()
        .isAny() && REFERENCE_QUERIES.has(callee.getName())) {
        return true;
    }
    return parameterTypes(call, index).some((type) => typeParts(type).some((part) => REFERENCE_TYPES.has(nameOf(part))));
}

/** Whether it takes a view as it is: a copy to compare (`CardCopy`), or a view type. */
function takesView(call: CallExpression, index: number): boolean {
    return parameterTypes(call, index).some((type) => typeParts(type).some((part) => nameOf(part) === 'ICardView' ||
      (/^I(?:Current|LastKnown)\w*Properties$/).test(nameOf(part))));
}

/** Whether a value can name a copy of a card: a card, a reference, a view, or `any`. */
function isCardLike(type: Type): boolean {
    return type.isAny() || typeParts(type).every((part) => part.isNull() || part.isUndefined() || isCardType(part) ||
      REFERENCE_TYPES.has(nameOf(part)) || (/^I(?:Current|LastKnown)\w*Properties$|^ICardView$/).test(nameOf(part)));
}

function isSetType(type: Type): boolean {
    return ['Set', 'ReadonlySet'].includes(type.getSymbol()?.getName() ?? '');
}

/**
 * How a read of `member` goes through the getter's view of a reference, which is what a view gives for a related card:
 * `''` as it is, `.asSameCopy()` first for a member only the card's full current view has (the reference's overload of
 * `getCurrentProperties` gives a view with only `isInPlay()`, `isAttached()` and `isResource()`, and a reference read
 * off a current view names the card's current copy), or `null` where no view of any card has it without a guard.
 */
function readOfReference(project: Project, presence: boolean, member: string): '' | '.asSameCopy()' | null {
    const views = project.getSourceFile(VIEWS_FILE);
    const has = (view: string) => !views || !!views.getInterface(view)?.getType()
        .getProperty(member);
    if (!presence) {
        return has('ILastKnownCardProperties') ? '' : null;
    }
    if (has('ICurrentRefProperties')) {
        return '';
    }
    return has('ICurrentCardProperties') ? '.asSameCopy()' : null;
}

/** The callbacks that props taking `excludeSource` check it before; `takesExcludeSource` confirms the props do. */
const EXCLUDE_SOURCE_CALLBACKS: ReadonlySet<string> = new Set(['cardCondition', 'matchTarget', 'attackerCondition']);

/** Whether a selector's props take `excludeSource`: one of the types the object is given as has it. */
function takesExcludeSource(object: Node): boolean {
    const type = Node.isObjectLiteralExpression(object) ? object.getContextualType() : undefined;
    return !!type && typeParts(type).some((part) => !!part.getProperty('excludeSource'));
}

/** Whether only the truth of an expression is used: under `!`, in `&&` or `||`, as a condition, or what a selector returns. */
function isTruthTested(node: Node): boolean {
    let child = node;
    for (let parent = node.getParent(); parent; child = parent, parent = parent.getParent()) {
        if (Node.isParenthesizedExpression(parent)) {
            continue;
        }
        if (Node.isPrefixUnaryExpression(parent)) {
            return parent.getOperatorToken() === SyntaxKind.ExclamationToken;
        }
        if (Node.isBinaryExpression(parent)) {
            const kind = parent.getOperatorToken().getKind();
            if (kind === SyntaxKind.AmpersandAmpersandToken || kind === SyntaxKind.BarBarToken ||
              (kind === SyntaxKind.QuestionQuestionToken && parent.getLeft() === child && parent.getRight().getKind() === SyntaxKind.FalseKeyword)) {
                continue;
            }
            return false;
        }
        if (Node.isConditionalExpression(parent)) {
            return parent.getCondition() === child;
        }
        if (Node.isIfStatement(parent) || Node.isWhileStatement(parent)) {
            return parent.getExpression() === child;
        }
        if ((Node.isArrowFunction(parent) && parent.getBody() === child) || Node.isReturnStatement(parent)) {
            const fn = Node.isReturnStatement(parent)
                ? parent.getFirstAncestor((ancestor) => Node.isArrowFunction(ancestor) || Node.isFunctionExpression(ancestor) ||
                  Node.isMethodDeclaration(ancestor) || Node.isFunctionDeclaration(ancestor))
                : parent;
            const owner = fn?.getParent();
            return Node.isPropertyAssignment(owner) && selectorCallbacks.has(owner.getName());
        }
        return false;
    }
    return false;
}

/** Whether `list.indexOf(x)` is compared to ask if `x` is in the list (`true`), is not (`false`), or neither (`null`). */
function membershipTest(binary: BinaryExpression): boolean | null {
    const operator = binary.getOperatorToken().getText();
    const value = binary.getRight().getText()
        .replace(/\s/g, '');
    if (((operator === '!==' || operator === '!=' || operator === '>') && value === '-1') || (operator === '>=' && value === '0')) {
        return true;
    }
    if (((operator === '===' || operator === '==') && value === '-1') || (operator === '<' && value === '0')) {
        return false;
    }
    return null;
}

/** `list.length` compared to ask whether the list is empty, or has anything. */
function lengthTest(node: Node, isList: (list: Node) => boolean): 'empty' | 'some' | null {
    const inner = unparenthesized(node);
    if (!Node.isBinaryExpression(inner)) {
        return null;
    }
    const left = inner.getLeft();
    if (!Node.isPropertyAccessExpression(left) || left.getName() !== 'length' || !isList(left.getExpression())) {
        return null;
    }
    const operator = inner.getOperatorToken().getText();
    const value = inner.getRight().getText();
    if ((operator === '===' || operator === '==') && value === '0') {
        return 'empty';
    }
    if (((operator === '>' || operator === '!==' || operator === '!=') && value === '0') || (operator === '>=' && value === '1')) {
        return 'some';
    }
    return null;
}

/** Whether a call is `<receiver>.some((a) => a.<flag>)`. */
function isSomeFlag(node: Node, isReceiver: (receiver: Node) => boolean, flag: string): boolean {
    const call = unparenthesized(node);
    if (!Node.isCallExpression(call) || call.getArguments().length !== 1) {
        return false;
    }
    const callee = call.getExpression();
    const callback = call.getArguments()[0];
    if (!Node.isPropertyAccessExpression(callee) || callee.getName() !== 'some' || !isReceiver(callee.getExpression()) ||
      (!Node.isArrowFunction(callback) && !Node.isFunctionExpression(callback))) {
        return false;
    }
    const parameters = callback.getParameters();
    const returned = returnedExpression(callback);
    return parameters.length === 1 && Node.isPropertyAccessExpression(returned) && returned.getName() === flag &&
      returned.getExpression().getText() === parameters[0].getName();
}

/** The card state getter, `cardStates.get…Properties(x)`. */
function isGetterCall(node: Node | undefined): boolean {
    if (!Node.isCallExpression(node) || node.getArguments().length !== 1) {
        return false;
    }
    const callee = node.getExpression();
    return Node.isPropertyAccessExpression(callee) && GETTERS.has(callee.getName()) && callee.getExpression().getText() === 'cardStates';
}

/**
 * `(upgrade) => upgrade.hasSomeTrait(Trait.X)`, or the same read through the getter: the trait, and the getter's call
 * if there is one. One trait only: `hasUpgradeWithTrait` takes one.
 */
function traitTest(callback: Node): { trait: Node; getter: CallExpression | null } | null {
    if (!Node.isArrowFunction(callback) && !Node.isFunctionExpression(callback)) {
        return null;
    }
    const parameters = callback.getParameters();
    const body = returnedExpression(callback);
    if (parameters.length !== 1 || !Node.isCallExpression(body) || body.getArguments().length !== 1) {
        return null;
    }
    const callee = body.getExpression();
    const trait = body.getArguments()[0];
    if (!Node.isPropertyAccessExpression(callee) || callee.getName() !== 'hasSomeTrait' || !Node.isPropertyAccessExpression(trait) ||
      trait.getExpression().getText() !== 'Trait') {
        return null;
    }
    let receiver: Node = callee.getExpression();
    let getter: CallExpression | null = null;
    if (Node.isCallExpression(receiver) && isGetterCall(receiver)) {
        getter = receiver;
        receiver = receiver.getArguments()[0];
    }
    return Node.isIdentifier(receiver) && receiver.getText() === parameters[0].getName() ? { trait, getter } : null;
}

class FileSwitch {
    private readonly renames: IEdit[] = [];
    private readonly casts: IEdit[] = [];
    private readonly uses: IEdit[] = [];
    private readonly notes: ISwitchNote[] = [];
    private readonly rewrites = new Map<SwitchRewrite, number>();
    private readonly plan: IFilePlan;
    private readonly threadable: Map<string, string | null>;
    private readonly cardClassMethods: MethodDeclaration[];

    /** Methods that need `cardStates` brought into scope, by key. */
    private readonly needing = new Set<string>();

    /** For each method, by key: the uses of `cardStates` the rewrites drop, and the methods where they add one. */
    private readonly cardStatesDropped = new Map<string, number>();
    private readonly cardStatesAdded = new Set<string>();
    private callbacks = 0;

    public constructor(private readonly sourceFile: SourceFile) {
        this.plan = planFile({ sourceFile, skipped: null, reads: [], untypedReads: [], candidateReads: [] });
        this.threadable = threadableMethods(this.plan.methods);
        this.cardClassMethods = sourceFile.getClasses().find((declaration) => declaration.isDefaultExport())
            ?.getMethods() ?? [];
    }

    public run(): ISwitchResult {
        for (const node of this.sourceFile.getDescendants()) {
            if (Node.isPropertyAssignment(node) && selectorCallbacks.has(node.getName())) {
                const initializer = node.getInitializer();
                if (Node.isArrowFunction(initializer) || Node.isFunctionExpression(initializer)) {
                    try {
                        this.switchCallback(initializer, node);
                    } catch (error) {
                        this.note(node, `the switch failed here (${error instanceof Error ? error.message : String(error)}): switch it by hand`);
                    }
                } else if (initializer && !isNullish(initializer)) {
                    this.note(node, `this \`${node.getName()}\` is not written where it is given, so its candidate is not switched: switch it by hand`);
                }
            } else if ((Node.isShorthandPropertyAssignment(node) || (Node.isMethodDeclaration(node) && Node.isObjectLiteralExpression(node.getParent()))) &&
              selectorCallbacks.has(node.getName())) {
                this.note(node, `this \`${node.getName()}\` is not written as a callback, so its candidate is not switched: switch it by hand`);
            } else if (Node.isCallExpression(node) && isAttachConditionCall(node)) {
                const condition = node.getArguments()[0];
                if (Node.isArrowFunction(condition) || Node.isFunctionExpression(condition)) {
                    try {
                        this.switchAttachCondition(condition);
                    } catch (error) {
                        this.note(node, `the switch failed here (${error instanceof Error ? error.message : String(error)}): switch it by hand`);
                    }
                } else if (condition) {
                    this.note(node, 'this attach condition is not written where it is given, so its `attachTarget` is not switched: switch it by hand');
                }
            }
        }

        const original = this.sourceFile.getFullText();
        const edits = [...this.renames, ...this.casts, ...this.uses, ...this.cardStatesEdits()];
        return {
            sourceFile: this.sourceFile,
            path: this.sourceFile.getFilePath(),
            original,
            text: edits.length > 0 ? applyEdits(original, edits, this.sourceFile.getFilePath()) : original,
            callbacks: this.callbacks,
            rewrites: this.rewrites,
            notes: this.notes
        };
    }

    private count(rewrite: SwitchRewrite, by = 1): void {
        this.rewrites.set(rewrite, (this.rewrites.get(rewrite) ?? 0) + by);
    }

    private note(node: Node, why: string): void {
        const line = node.getStartLineNumber();
        if (!this.notes.some((note) => note.line === line && note.why === why)) {
            this.notes.push({ line, code: oneLine(node.getText()), why });
        }
    }

    private switchCallback(callback: Callback, property: PropertyAssignment): void {
        const parameter = callback.getParameters()[0];
        if (!parameter) {
            return;
        }
        const nameNode = parameter.getNameNode();
        if (!Node.isIdentifier(nameNode)) {
            this.note(parameter, 'the candidate is destructured: switch it by hand');
            return;
        }
        this.callbacks++;
        const oldName = nameNode.getText();
        const references = new Set<Node>(referencesTo(parameter, callback));
        const newName = this.newNameFor(oldName, callback);
        const candidate: ICandidate = { callback, property, parameter, name: newName ?? oldName, references, claimed: [] };

        // the view comes from the selector's filters, not from an annotation
        const typeNode = parameter.getTypeNode();
        if (typeNode) {
            this.renames.push({ start: nameNode.getEnd(), end: typeNode.getEnd(), build: () => '' });
            this.count(SwitchRewrite.Annotation);
            if (!['Card', 'any'].includes(typeNode.getText())) {
                this.note(parameter, `the candidate was annotated \`${typeNode.getText()}\`; its view now comes from the selector's filters, so check what the callback reads`);
            }
        }
        if (newName) {
            this.renames.push({ start: nameNode.getStart(), end: nameNode.getEnd(), build: () => newName });
            for (const reference of references) {
                const shorthand = Node.isShorthandPropertyAssignment(reference.getParent());
                this.renames.push({ start: reference.getStart(), end: reference.getEnd(), build: () => (shorthand ? `${oldName}: ${newName}` : newName) });
            }
            this.count(SwitchRewrite.Renamed);
        }
        this.switchUses(candidate);
    }

    /**
     * An upgrade's attach condition, whose candidate is `context.attachTarget` (D-38): switched as a selector callback's
     * candidate is, but a property keeps its name.
     */
    private switchAttachCondition(callback: Callback): void {
        const context = callback.getParameters()[0];
        if (!context) {
            return;
        }
        if (!Node.isIdentifier(context.getNameNode())) {
            this.note(context, 'the attach condition\'s context is destructured, so its `attachTarget` is not switched: switch it by hand');
            return;
        }
        const references = new Set<Node>(referencesTo(context, callback)
            .map((reference) => reference.getParent())
            .filter((access) => Node.isPropertyAccessExpression(access) && access.getName() === 'attachTarget' &&
              isAttachConditionContext(access.getExpression())));
        if (references.size === 0) {
            return;
        }
        this.callbacks++;
        this.switchUses({ callback, property: null, parameter: null, name: `${context.getName()}.attachTarget`, references, claimed: [] });
    }

    /** Drops the candidate's casts, then rewrites what each reference to it is used for. */
    private switchUses(candidate: ICandidate): void {
        for (const reference of candidate.references) {
            const site = siteOf(reference);
            if (site !== reference) {
                this.casts.push({ ...range(site), build: render(reference) });
                this.count(SwitchRewrite.Cast);
            }
        }

        // whole expressions first: the references in them are not looked at again
        this.excludeSource(candidate);
        this.abilityLists(candidate);
        for (const reference of candidate.references) {
            if (!within(reference, candidate.claimed)) {
                this.use(candidate, siteOf(reference));
            }
        }
    }

    /** The name and `Current`, as the lint rule for selector callbacks asks; `null` to keep it (`_card`, `cardCurrent`). */
    private newNameFor(name: string, callback: Callback): string | null {
        if (name.startsWith('_') || (/^[a-z]\w*Current\d*$/).test(name)) {
            return null;
        }
        const newName = `${name}Current`;
        if (callback.getDescendantsOfKind(SyntaxKind.Identifier).some((identifier) => identifier.getText() === newName)) {
            this.note(callback, `\`${newName}\` is taken in the callback, so the candidate keeps the name \`${name}\`: rename it by hand`);
            return null;
        }
        return newName;
    }

    /**
     * A callback whose props take `excludeSource` (a target resolver's `cardCondition`, a constant ability's
     * `matchTarget`, an attack's `attackerCondition`) that is `card !== context.source`, or starts with it:
     * `excludeSource` asks that.
     */
    private excludeSource(candidate: ICandidate): void {
        const { callback, property, parameter } = candidate;
        if (!property || !parameter) {
            return;
        }
        const object = property.getParent();
        const context = callback.getParameters()[1];
        const body = returnedExpression(callback);
        if (!EXCLUDE_SOURCE_CALLBACKS.has(property.getName()) || !Node.isObjectLiteralExpression(object) || object.getProperty('excludeSource') ||
          !context || !Node.isIdentifier(context.getNameNode()) || !body || !takesExcludeSource(object)) {
            return;
        }
        const operands = conjuncts(body);
        const first = unparenthesized(operands[0]);
        const isSource = (node: Node) => {
            const inner = unparenthesized(node);
            return Node.isPropertyAccessExpression(inner) && inner.getName() === 'source' && declarationOf(inner.getExpression()) === context;
        };
        if (!Node.isBinaryExpression(first) || !EQUALITY.get(first.getOperatorToken().getKind()) ||
          !((candidate.references.has(stripped(first.getLeft())) && isSource(first.getRight())) ||
            (candidate.references.has(stripped(first.getRight())) && isSource(first.getLeft())))) {
            return;
        }

        const excludeSource = 'excludeSource: true';
        if (operands.length === 1) {
            this.uses.push({ ...range(property), build: () => excludeSource });
            candidate.claimed.push(range(property));
        } else {
            const text = this.sourceFile.getFullText();
            const start = property.getStart();
            const indent = text.slice(text.lastIndexOf('\n', start - 1) + 1, start);
            this.uses.push({ start, end: start, build: () => ((/^[ \t]*$/).test(indent) ? `${excludeSource},\n${indent}` : `${excludeSource}, `) });
            this.uses.push({ start: operands[0].getStart(), end: operands[1].getStart(), build: () => '' });
            candidate.claimed.push(range(operands[0]));
            const stillUsed = referencesTo(context, callback).some((reference) => !within(reference, [range(operands[0])]));
            if (!stillUsed && callback.getParameters().length === 2) {
                this.uses.push({ start: parameter.getEnd(), end: context.getEnd(), build: () => '' });
                this.count(SwitchRewrite.ContextParameter);
            }
        }
        this.count(SwitchRewrite.ExcludeSource);
    }

    /** The lists of the candidate's abilities, in the shapes card code tests them, as the view's questions. */
    private abilityLists(candidate: ICandidate): void {
        const isCandidate = (node: Node) => candidate.references.has(stripped(node));
        const calls = (node: Node, method: string) => {
            const call = unparenthesized(node);
            const callee = Node.isCallExpression(call) && call.getArguments().length === 0 ? call.getExpression() : null;
            return Node.isPropertyAccessExpression(callee) && callee.getName() === method && isCandidate(callee.getExpression());
        };
        const listOf = (method: string) => (list: Node) => calls(list, method);
        const keywords = (list: Node) => Node.isPropertyAccessExpression(list) && list.getName() === 'keywords' && isCandidate(list.getExpression());

        const rewrite = (start: Node, end: Node, text: string) => {
            this.uses.push({ start: start.getStart(), end: end.getEnd(), build: () => text });
            candidate.claimed.push({ start: start.getStart(), end: end.getEnd() });
            this.count(SwitchRewrite.Abilities);
        };

        for (const binary of candidate.callback.getDescendantsOfKind(SyntaxKind.BinaryExpression)) {
            const parent = binary.getParent();
            if (!isAnd(binary) || (isAnd(parent) && parent.getLeft() === binary) || within(binary, candidate.claimed)) {
                continue;
            }
            const operands = conjuncts(binary);
            for (let i = 0; i < operands.length; i++) {
                const next = operands[i + 1];
                if (next && calls(operands[i], 'canRegisterTriggeredAbilities')) {
                    if (lengthTest(next, listOf('getWhenDefeatedAbilities')) === 'some') {
                        rewrite(operands[i], next, `${candidate.name}.hasWhenDefeatedAbility()`);
                        i++;
                        continue;
                    }
                    if (isSomeFlag(next, listOf('getTriggeredAbilities'), 'isWhenPlayed')) {
                        rewrite(operands[i], next, `${candidate.name}.hasWhenPlayedAbility()`);
                        i++;
                        continue;
                    }
                    if (isSomeFlag(next, listOf('getTriggeredAbilities'), 'isWhenDefeated')) {
                        rewrite(operands[i], next, `${candidate.name}.hasWhenDefeatedAbility()`);
                        this.note(next, WHEN_DEFEATED_NOTE);
                        i++;
                        continue;
                    }
                }
                // no abilities of any kind, and no keywords: four tests, in any order
                const four = operands.slice(i, i + 4);
                const kinds = four.map((operand) => {
                    if (lengthTest(operand, listOf('getConstantAbilities')) === 'empty') {
                        return 'constant';
                    }
                    if (lengthTest(operand, listOf('getActionAbilities')) === 'empty') {
                        return 'action';
                    }
                    if (lengthTest(operand, listOf('getTriggeredAbilities')) === 'empty') {
                        return 'triggered';
                    }
                    return lengthTest(operand, keywords) === 'empty' ? 'keywords' : null;
                });
                if (four.length === 4 && !kinds.includes(null) && new Set(kinds).size === 4) {
                    rewrite(four[0], four[3], `!${candidate.name}.hasAnyAbility()`);
                    i += 3;
                }
            }
        }

        for (const call of candidate.callback.getDescendantsOfKind(SyntaxKind.CallExpression)) {
            if (!within(call, candidate.claimed) && isSomeFlag(call, listOf('getTriggeredAbilities'), 'isWhenDefeated')) {
                rewrite(call, call, `${candidate.name}.hasWhenDefeatedAbility()`);
                this.note(call, WHEN_DEFEATED_NOTE);
            }
        }
    }

    /** What a reference to the candidate is used for, outside the whole expressions rewritten already. */
    private use(candidate: ICandidate, site: Node): void {
        const parent = site.getParent();
        if (Node.isPropertyAccessExpression(parent) && parent.getExpression() === site) {
            this.member(candidate, parent, site);
        } else if (Node.isBinaryExpression(parent) && EQUALITY.has(parent.getOperatorToken().getKind())) {
            this.comparison(parent, site);
        } else if (Node.isCallExpression(parent) && parent.getArguments().includes(site)) {
            this.argument(candidate, parent, site);
        } else if (Node.isVariableDeclaration(parent) || Node.isPropertyAssignment(parent) || Node.isShorthandPropertyAssignment(parent) ||
          Node.isArrayLiteralExpression(parent) || Node.isReturnStatement(parent) || Node.isSpreadElement(parent) ||
          (Node.isBinaryExpression(parent) && parent.getOperatorToken().getKind() === SyntaxKind.EqualsToken)) {
            this.note(site, 'the candidate is kept or handed on as a card, and after the switch it is a view: switch it by hand');
        } else if (passesOn(parent, site)) {
            this.note(parent, 'gives the candidate on as its value, which after the switch is a view: switch it by hand');
        } else if (Node.isBinaryExpression(parent) && [SyntaxKind.InstanceOfKeyword, SyntaxKind.InKeyword].includes(parent.getOperatorToken().getKind())) {
            this.note(parent, 'asks what the candidate is as an object, which a view answers differently: switch it by hand');
        } else if (Node.isNewExpression(parent)) {
            this.note(parent, 'hands the candidate to a constructor, which the switch does not look into: switch it by hand');
        } else if (Node.isElementAccessExpression(parent)) {
            this.note(parent, parent.getExpression() === site
                ? 'indexes the candidate, which after the switch is a view: switch it by hand'
                : 'looks something up by the candidate, which after the switch is a view: switch it by hand');
        } else if (Node.isParenthesizedExpression(parent)) {
            this.note(parent, 'the candidate is in parentheses alone, which the switch does not look through: switch it by hand');
        }
    }

    private member(candidate: ICandidate, access: PropertyAccessExpression, site: Node): void {
        const name = access.getName();
        const known = cardMembers.get(name);
        if (known?.calledOnCard && !known.calledOnView) {
            const call = callOf(access);
            if (call && call.getArguments().length === 0) {
                const dot = access.hasQuestionDotToken() ? '?.' : '.';
                this.uses.push({ ...range(call), build: (renderRange) => `${render(site)(renderRange)}${dot}${known.viewName}` });
                this.count(SwitchRewrite.Accessor);
            } else {
                this.note(access, `\`${name}\` is not called here, and the views have \`${known.viewName}\` in its place`);
            }
            return;
        }
        if (name === 'parentCard' || name === 'parentUnit') {
            this.attachment(access, site);
        } else if (name === 'upgrades' || name === 'capturedUnits') {
            this.attached(candidate, access, site);
        } else if (name === 'inPlayId') {
            this.note(access, 'reads the candidate\'s `inPlayId`: the view names the copy with `ref` instead');
        } else if (ABILITY_LISTS.has(name)) {
            this.note(access, `reads \`${name}()\`, which the views have only as \`hasWhenDefeatedAbility()\`, \`hasWhenPlayedAbility()\` and \`hasAnyAbility()\``);
        }
    }

    private comparison(binary: BinaryExpression, site: Node): void {
        const other = binary.getLeft() === site ? binary.getRight() : binary.getLeft();
        if (isNullish(other)) {
            return;
        }
        if (!isCardLike(other.getType())) {
            this.note(binary, 'compares the candidate with something that is not a card');
            return;
        }
        const not = EQUALITY.get(binary.getOperatorToken().getKind()) ? '!' : '';
        this.uses.push({ ...range(binary), build: (renderRange) => `${not}${render(site)(renderRange)}.is(${render(other)(renderRange)})` });
        this.count(SwitchRewrite.Is);
    }

    private argument(candidate: ICandidate, call: CallExpression, site: Node): void {
        const callee = call.getExpression();
        const args = call.getArguments();
        const index = args.indexOf(site);
        const calleeName = Node.isPropertyAccessExpression(callee) ? callee.getName() : oneLine(callee.getText(), 40);

        if (Node.isPropertyAccessExpression(callee) && index === 0) {
            const list = callee.getExpression();
            const optional = callee.hasQuestionDotToken() || hasOptionalChain(list);
            const fromIndexNote = `\`${calleeName}\` is given a position to search from, which \`isOneOf()\` does not take: switch it by hand`;
            if (calleeName === 'includes' || (calleeName === 'has' && isSetType(list.getType()))) {
                if (args.length === 1) {
                    this.oneOf(call, site, list, optional, false);
                } else {
                    this.note(call, fromIndexNote);
                }
                return;
            }
            if (calleeName === 'indexOf') {
                const binary = call.getParent();
                const membership = Node.isBinaryExpression(binary) && binary.getLeft() === call ? membershipTest(binary) : null;
                if (args.length !== 1) {
                    this.note(call, fromIndexNote);
                } else if (membership === null || optional) {
                    this.note(call, 'takes the candidate\'s index in a list other than to ask whether it is there: switch it by hand');
                } else {
                    this.oneOf(binary, site, list, false, !membership);
                }
                return;
            }
            if (calleeName === 'has') {
                this.note(call, 'asks a collection that is not a `Set` whether it has the candidate');
                return;
            }
            if (calleeName === 'getIdentity' && list.getText() === 'cardStates' && args.length === 1) {
                // the reference to the card's current copy, which is the view's own
                this.uses.push({ ...range(call), build: (renderRange) => `${render(site)(renderRange)}.ref` });
                this.dropCardStatesUse(call);
                this.count(SwitchRewrite.Ref);
                return;
            }
        }
        if (Node.isPropertyAccessExpression(callee) && calleeName === 'is' && callee.getExpression().getText() === 'Object') {
            this.note(call, '`Object.is` compares the candidate as `===` does, which is never true for a view against a card: use `is()`');
            return;
        }

        // only a view has these, so on an untyped receiver they are a view's, which takes the candidate as the view it
        // is; on a typed receiver `takesView` below answers
        const receiverType = Node.isPropertyAccessExpression(callee) ? callee.getExpression().getType() : null;
        if (COMPARING_MEMBERS.has(calleeName) && receiverType?.isAny()) {
            return;
        }

        // `query(card, card.inPlayId)`: the reference names the same copy
        const next = args[index + 1];
        if (Node.isPropertyAccessExpression(next) && next.getName() === 'inPlayId' && candidate.references.has(stripped(next.getExpression()))) {
            if (takesReference(call, index)) {
                this.uses.push({ start: site.getStart(), end: next.getEnd(), build: (renderRange) => `${render(site)(renderRange)}.ref` });
                candidate.claimed.push(range(next));
                this.count(SwitchRewrite.Ref);
            } else {
                this.note(call, `hands \`${calleeName}()\` the candidate and its \`inPlayId\`, and it takes no reference: switch it by hand`);
            }
            return;
        }
        if (takesView(call, index)) {
            return;
        }
        if (takesReference(call, index)) {
            this.uses.push({ ...range(site), build: (renderRange) => `${render(site)(renderRange)}.ref` });
            this.count(SwitchRewrite.Ref);
            return;
        }
        const untyped = parameterTypes(call, index).some((type) => type.isAny());
        this.note(call, untyped
            ? `hands the candidate to \`${calleeName}()\`, which takes it untyped, so it would be given the view without a compile error: switch it by hand`
            : `hands the candidate to \`${calleeName}()\`, which takes a card and no reference: switch it by hand`);
    }

    /** `x.isOneOf(list)` in place of `target`, which asks whether `list` has the candidate (`not`: whether it has not). */
    private oneOf(target: Node, site: Node, list: Node, optional: boolean, not: boolean): void {
        if (optional && !isTruthTested(target)) {
            this.note(target, 'asks an optional list for the candidate where more than the answer\'s truth is used');
            return;
        }
        this.uses.push({
            ...range(target),
            build: (renderRange) => `${not ? '!' : ''}${render(site)(renderRange)}.isOneOf(${render(list)(renderRange)}${optional ? ' ?? []' : ''})`
        });
        this.count(SwitchRewrite.IsOneOf);
    }

    /** `parentCard` and `parentUnit`: a reference on the view. */
    private attachment(access: PropertyAccessExpression, site: Node): void {
        const isParentCard = access.getName() === 'parentCard';
        const parent = access.getParent();
        if (access.hasQuestionDotToken()) {
            this.note(access, `reads \`${access.getName()}\` with optional chaining, which the view's questions do not keep`);
            return;
        }
        if (Node.isBinaryExpression(parent) && EQUALITY.has(parent.getOperatorToken().getKind())) {
            const other = parent.getLeft() === access ? parent.getRight() : parent.getLeft();
            if (isNullish(other)) {
                // the view has the reference exactly where the card has the card
                return;
            }
            if (!isParentCard) {
                this.note(parent, `compares \`${oneLine(access.getText())}\`, a reference on the view: switch it by hand`);
                return;
            }
            const not = EQUALITY.get(parent.getOperatorToken().getKind()) ? '!' : '';
            this.uses.push({ ...range(parent), build: (renderRange) => `${not}${render(site)(renderRange)}.isAttachedTo(${render(other)(renderRange)})` });
            this.count(SwitchRewrite.Attachment);
            return;
        }
        if (Node.isPropertyAccessExpression(parent) && parent.getExpression() === access) {
            if (!(isParentCard && this.attachmentQuestion(parent, site))) {
                this.readThrough(parent, access);
            }
            return;
        }
        if (Node.isCallExpression(parent) && parent.getArguments().includes(access)) {
            if (isGetterCall(parent)) {
                // read through the getter already, as the sweep writes it: the questions the view has become its own
                const read = parent.getParent();
                if (isParentCard && Node.isPropertyAccessExpression(read) && read.getExpression() === parent && this.attachmentQuestion(read, site)) {
                    this.dropCardStatesUse(parent);
                } else {
                    this.currentReadOfReference(parent);
                }
                return;
            }
            if (takesReference(parent, parent.getArguments().indexOf(access))) {
                return;
            }
        }
        this.note(access, `uses \`${oneLine(access.getText())}\` as a card, and on the view it is a reference: switch it by hand`);
    }

    /** `.isBase()`, `.isUnit()` and `.controller` of the parent card, on it or on its view: the view's own questions. */
    private attachmentQuestion(read: PropertyAccessExpression, site: Node): boolean {
        const member = read.getName();
        const call = callOf(read);
        const candidate = render(site);
        if (member === 'controller' && !call) {
            this.uses.push({ ...range(read), build: (renderRange) => `${candidate(renderRange)}.parentCardController` });
        } else if (member === 'isBase' && call?.getArguments().length === 0) {
            this.uses.push({ ...range(call), build: (renderRange) => `${candidate(renderRange)}.isAttachedToBase()` });
        } else if (member === 'isUnit' && call?.getArguments().length === 0) {
            // an upgrade in play is attached to a unit or to a base
            const parent = call.getParent();
            if (Node.isPrefixUnaryExpression(parent) && parent.getOperatorToken() === SyntaxKind.ExclamationToken) {
                this.uses.push({ ...range(parent), build: (renderRange) => `${candidate(renderRange)}.isAttachedToBase()` });
            } else {
                const operand = (Node.isPropertyAccessExpression(parent) || Node.isElementAccessExpression(parent) || Node.isCallExpression(parent)) &&
                  parent.getExpression() === call;
                this.uses.push({ ...range(call), build: (renderRange) => (operand ? `(!${candidate(renderRange)}.isAttachedToBase())` : `!${candidate(renderRange)}.isAttachedToBase()`) });
            }
        } else {
            return false;
        }
        this.count(SwitchRewrite.Attachment);
        return true;
    }

    /** `upgrades` and `capturedUnits`: references on the view. */
    private attached(candidate: ICandidate, access: PropertyAccessExpression, site: Node): void {
        const member = access.getName();
        const isUpgrades = member === 'upgrades';
        const parent = access.getParent();
        if (!access.hasQuestionDotToken() && Node.isPropertyAccessExpression(parent) && parent.getExpression() === access && !parent.hasQuestionDotToken()) {
            const method = parent.getName();
            const call = callOf(parent);
            if (!call && method === 'length') {
                return;
            }
            const args = call?.getArguments() ?? [];
            if (call && isUpgrades && method === 'includes' && args.length === 1) {
                this.uses.push({ ...range(call), build: (renderRange) => `${render(site)(renderRange)}.hasUpgrade(${render(args[0])(renderRange)})` });
                this.count(SwitchRewrite.Upgrades);
                return;
            }
            const trait = call && isUpgrades && method === 'some' && args.length === 1 ? traitTest(args[0]) : null;
            if (trait) {
                this.uses.push({ ...range(call), build: (renderRange) => `${render(site)(renderRange)}.hasUpgradeWithTrait(${render(trait.trait)(renderRange)})` });
                if (trait.getter) {
                    this.dropCardStatesUse(trait.getter);
                }
                this.count(SwitchRewrite.Upgrades);
                return;
            }
            const callback = args[0];
            const elements = call ? arrayCallbackElements.get(method) : undefined;
            if (elements && (Node.isArrowFunction(callback) || Node.isFunctionExpression(callback))) {
                for (const index of elements) {
                    const element = callback.getParameters()[index];
                    if (element && Node.isIdentifier(element.getNameNode())) {
                        this.elementReads(element, callback, member);
                    }
                }
                const counted = Node.isPropertyAccessExpression(call.getParent()) && call.getParent().getText()
                    .endsWith('.length');
                if (method === 'find' || method === 'findLast' || method === 'map' || method === 'flatMap' || (method === 'filter' && !counted)) {
                    this.note(call, `\`${method}\` over the candidate's \`${member}\` gives back references or values from them, not cards: check what uses it`);
                }
                return;
            }
        }
        if (Node.isCallExpression(parent) && parent.getArguments().includes(access) && takesReference(parent, parent.getArguments().indexOf(access))) {
            return;
        }
        this.note(access, `uses \`${oneLine(access.getText())}\` as cards, and on the view they are references: switch it by hand`);
    }

    /** The element of a callback over the candidate's upgrades or captured units: a reference on the view. */
    private elementReads(element: ParameterDeclaration, callback: Callback, member: string): void {
        for (const reference of referencesTo(element, callback)) {
            const parent = reference.getParent();
            if (Node.isPropertyAccessExpression(parent) && parent.getExpression() === reference) {
                this.readThrough(parent, reference);
            } else if (Node.isCallExpression(parent) && isGetterCall(parent)) {
                this.currentReadOfReference(parent);
            } else if (!(Node.isCallExpression(parent) && parent.getArguments().includes(reference) &&
              takesReference(parent, parent.getArguments().indexOf(reference)))) {
                this.note(reference, `uses \`${element.getName()}\`, one of the candidate's \`${member}\`, as a card, and on the view it is a reference: switch it by hand`);
            }
        }
    }

    /** A read of a card that the candidate's view gives as a reference: through the getter, as the sweep writes one. */
    private readThrough(read: PropertyAccessExpression, card: Node): void {
        const member = read.getName();
        const known = cardMembers.get(member);
        if (!known) {
            this.note(read, `reads \`${member}\` on \`${oneLine(card.getText(), 40)}\`, a reference on the view, and the views do not have \`${member}\``);
            return;
        }
        if (read.hasQuestionDotToken()) {
            this.note(read, `reads \`${member}\` with optional chaining on \`${oneLine(card.getText(), 40)}\`, a reference on the view`);
            return;
        }
        const via = readOfReference(this.sourceFile.getProject(), !!known.presence, known.viewName);
        if (via === null) {
            this.note(read, `reads \`${member}\` on \`${oneLine(card.getText(), 40)}\`, a reference on the view, and the getter's view has \`${known.viewName}\` only after a guard: switch it by hand`);
            return;
        }
        const unreachable = this.bringCardStates(read);
        if (unreachable !== null) {
            this.note(read, `reads \`${oneLine(card.getText(), 40)}\`, a reference on the view, which takes the getter, but \`cardStates\` cannot be brought into scope: ${unreachable}`);
            return;
        }
        const call = callOf(read);
        const getter = known.presence ? 'getCurrentProperties' : 'getLastKnownProperties';
        const target = call && !known.calledOnView ? call : read;
        this.uses.push({ ...range(target), build: (renderRange) => `cardStates.${getter}(${render(card)(renderRange)})${via}.${known.viewName}` });
        this.count(SwitchRewrite.ReadThrough);
    }

    /**
     * A read through `cardStates.getCurrentProperties(x)`, as the sweep writes one, where `x` is a card the view gives
     * as a reference: a member that the reference's view lacks is read after `.asSameCopy()`.
     */
    private currentReadOfReference(getterCall: CallExpression): void {
        const callee = getterCall.getExpression();
        const read = getterCall.getParent();
        if (Node.isPropertyAccessExpression(callee) && callee.getName() === 'getCurrentProperties' && Node.isPropertyAccessExpression(read) &&
          read.getExpression() === getterCall && readOfReference(this.sourceFile.getProject(), true, read.getName()) === '.asSameCopy()') {
            this.uses.push({ start: getterCall.getEnd(), end: getterCall.getEnd(), build: () => '.asSameCopy()' });
            this.count(SwitchRewrite.ReadThrough);
        }
    }

    /** The key of the card class's method around a node, as `plan.ts` keys methods. */
    private methodKeyOf(node: Node): string | null {
        const method = this.cardClassMethods.find((candidate) => candidate.getStart() <= node.getStart() && node.getEnd() <= candidate.getEnd());
        return method ? `${method.getName()}@${method.getStart()}` : null;
    }

    /** Brings `cardStates` into scope where a read needs it. Returns why it cannot, or `null`. */
    private bringCardStates(node: Node): string | null {
        const key = this.methodKeyOf(node);
        if (key) {
            this.cardStatesAdded.add(key);
        }
        if (cardStatesInScopeAt(node)) {
            return null;
        }
        if (!key) {
            return 'it is outside the card class\'s methods';
        }
        const reason = this.threadable.get(key);
        if (reason) {
            return reason;
        }
        this.needing.add(key);
        return null;
    }

    private dropCardStatesUse(getterCall: CallExpression): void {
        const key = this.methodKeyOf(getterCall);
        if (key) {
            this.cardStatesDropped.set(key, (this.cardStatesDropped.get(key) ?? 0) + 1);
        }
    }

    /**
     * `cardStates` into scope where a read through the getter needs it, and out of a setup method where the switch
     * leaves it unused, as the sweep would have left the method had it been written so.
     */
    private cardStatesEdits(): IEdit[] {
        const { edits, given } = cardStatesParameterEdits(this.plan.methods, this.needing);
        if (given.size > 0) {
            this.count(SwitchRewrite.CardStatesAdded, given.size);
            if (!this.plan.hasCardStateGetterImport) {
                const at = this.plan.importInsertAt;
                const line = `import type { ICardStateGetter } from '${this.plan.cardStateGetterModule}';`;
                edits.push({ start: at, end: at, build: () => (at === 0 ? `${line}\n` : `\n${line}`) });
            }
        }
        for (const [key, dropped] of this.cardStatesDropped) {
            const method = this.cardClassMethods.find((candidate) => `${candidate.getName()}@${candidate.getStart()}` === key);
            const parameters = method?.getParameters() ?? [];
            const last = parameters[parameters.length - 1];
            if (this.cardStatesAdded.has(key) || !method || !SETUP_METHODS.has(method.getName()) || parameters.length < 2 || last.getName() !== 'cardStates') {
                continue;
            }
            const uses = method.getDescendantsOfKind(SyntaxKind.Identifier).filter((identifier) => identifier.getText() === 'cardStates' &&
              identifier !== last.getNameNode() && declarationOf(identifier) === last).length;
            if (uses <= dropped) {
                edits.push({ start: parameters[parameters.length - 2].getEnd(), end: last.getEnd(), build: () => '' });
                this.count(SwitchRewrite.CardStatesRemoved);
            }
        }
        return edits;
    }
}

/** The switch's rewrites of one card file, or `null` for a file that is not a card. */
export function switchFile(sourceFile: SourceFile): ISwitchResult | null {
    return skipReasonFor(sourceFile) === SkipReason.NotACard ? null : new FileSwitch(sourceFile).run();
}

/** The engine file that declares what a selector's callbacks receive. */
const CANDIDATE_FILE = path.join(ROOT, 'server', 'game', 'TargetInterfaces.ts');

/** The types the mapping below uses, added to that file with it. */
const VIEW_CANDIDATE_TYPES = `
import type { ICurrentCardProperties as SwitchCard, ICurrentInPlayCardProperties as SwitchInPlayCard, ICurrentUnitInPlayProperties as SwitchUnitInPlay,
    ICurrentUnitProperties as SwitchUnit, ICurrentUpgradeInPlayProperties as SwitchUpgradeInPlay, ICurrentUpgradeProperties as SwitchUpgrade } from './core/lki/CardPropertiesInterfaces';
import type { CardType as SwitchCardType, WildcardCardType as SwitchWildcardCardType, WildcardZoneName as SwitchWildcardZoneName,
    ZoneName as SwitchZoneName } from './core/Constants';
type SwitchElement<T> = T extends readonly (infer E)[] ? E : T;
type SwitchUnitTypes = SwitchCardType.BasicUnit | SwitchCardType.NonTokenLeaderUnit | SwitchCardType.TokenLeaderUnit | SwitchCardType.TokenUnit |
    SwitchWildcardCardType.Unit | SwitchWildcardCardType.NonLeaderUnit | SwitchWildcardCardType.LeaderUnit | SwitchWildcardCardType.NonTokenUnit;
type SwitchUpgradeTypes = SwitchCardType.BasicUpgrade | SwitchCardType.TokenUpgrade | SwitchCardType.LeaderUpgrade | SwitchCardType.NonLeaderUnitUpgrade |
    SwitchWildcardCardType.Upgrade | SwitchWildcardCardType.NonLeaderUpgrade | SwitchWildcardCardType.UnitUpgrade;
type SwitchInPlayZones = SwitchZoneName.GroundArena | SwitchZoneName.SpaceArena | SwitchWildcardZoneName.AnyArena | SwitchWildcardZoneName.AnyAttackable;
`;

/**
 * The mapping the switch gives `Candidate` (D-38): a selector's filters to the narrowest current view they make sound,
 * a unit or an upgrade in an arena to its in-play view (adapted from the option-3 prototype). While the engine still
 * maps every candidate to `Card`, the switch's type-check and its tests put this in its place, in memory only.
 */
const VIEW_CANDIDATE = `[SwitchElement<TType>] extends [SwitchUnitTypes]
    ? ([SwitchElement<TZone>] extends [SwitchInPlayZones] ? SwitchUnitInPlay : SwitchUnit)
    : [SwitchElement<TType>] extends [SwitchUpgradeTypes]
        ? ([SwitchElement<TZone>] extends [SwitchInPlayZones] ? SwitchUpgradeInPlay : SwitchUpgrade)
        : [SwitchElement<TZone>] extends [SwitchInPlayZones] ? SwitchInPlayCard : SwitchCard`;

/** The engine file that declares what an upgrade's attach condition is given. */
const ATTACH_CONTEXT_FILE = path.join(ROOT, 'server', 'game', 'Interfaces.ts');

/** The view the switch gives an attach condition's `attachTarget`: an upgrade attaches to a unit in play, or a base. */
const VIEW_ATTACH_TARGET = 'import(\'./core/lki/CardPropertiesInterfaces\').ICurrentInPlayCardProperties';

/**
 * Makes `Candidate` map to views in the project, and an attach condition's `attachTarget` a view, in memory, while the
 * engine's are still the placeholder `Card`. Returns what puts them back; leaves each as it is once the engine changes
 * it itself.
 */
export function withViewCandidates(project: Project): () => void {
    const candidate = project.getSourceFile(CANDIDATE_FILE)?.getTypeAlias('Candidate');
    const attachContext = project.getSourceFile(ATTACH_CONTEXT_FILE)?.getInterface('IAttachCardContext');
    const restores = [
        replaceTypeNode(candidate?.getTypeNode(), VIEW_CANDIDATE, VIEW_CANDIDATE_TYPES),
        replaceTypeNode(attachContext?.getProperty('attachTarget')?.getTypeNode(), VIEW_ATTACH_TARGET)
    ];
    return () => restores.forEach((restore) => restore());
}

/** Puts `replacement` in place of a type that is still `Card` (and `added` at the end of its file); returns what undoes it. */
function replaceTypeNode(typeNode: Node | undefined, replacement: string, added = ''): () => void {
    if (!typeNode || typeNode.getText() !== 'Card') {
        return () => undefined;
    }
    const file = typeNode.getSourceFile();
    const original = file.getFullText();
    file.replaceWithText(`${original.slice(0, typeNode.getStart())}${replacement}${original.slice(typeNode.getEnd())}${added ? `\n${added}` : ''}`);
    return () => {
        file.replaceWithText(original);
    };
}

/** The selector callback around a position, if the engine still hands its candidate as a card: its declaration has not switched. */
function unswitchedCallbackAt(sourceFile: SourceFile, position: number): string | null {
    for (let node: Node | undefined = sourceFile.getDescendantAtPos(position); node; node = node.getParent()) {
        const owner = node.getParent();
        if ((Node.isArrowFunction(node) || Node.isFunctionExpression(node)) && Node.isPropertyAssignment(owner) && selectorCallbacks.has(owner.getName())) {
            const candidate = node.getParameters()[0];
            return candidate && isCardType(candidate.getType()) ? owner.getName() : null;
        }
    }
    return null;
}

/**
 * Type-checks the switched files against views (`withViewCandidates`), and returns their errors. The project is left as
 * it was.
 */
export function checkSwitched(project: Project, results: readonly ISwitchResult[]): ISwitchError[] {
    const restore = withViewCandidates(project);
    try {
        for (const result of results) {
            result.sourceFile.replaceWithText(result.text);
        }
        const errors: ISwitchError[] = [];
        for (const result of results) {
            for (const diagnostic of result.sourceFile.getPreEmitDiagnostics()) {
                errors.push({
                    path: result.path,
                    line: diagnostic.getLineNumber() ?? 0,
                    message: messageOf(diagnostic),
                    unswitchedCallback: unswitchedCallbackAt(result.sourceFile, diagnostic.getStart() ?? 0)
                });
            }
        }
        return errors;
    } finally {
        for (const result of results) {
            result.sourceFile.replaceWithText(result.original);
        }
        restore();
    }
}

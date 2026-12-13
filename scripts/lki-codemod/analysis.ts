/**
 * Finds every read of a card in card code, and decides for each one which view it goes to (D-37). A read of a
 * candidate (D-38) goes to neither: it stays as it is. Changes nothing; the transformation and the report both start
 * from this.
 */

import { Node, SyntaxKind, VariableDeclarationKind } from 'ts-morph';
import type { ArrowFunction, AsExpression, FunctionDeclaration, FunctionExpression, MethodDeclaration, NonNullExpression, ParameterDeclaration,
    ParenthesizedExpression, Project, PropertyAccessExpression, SatisfiesExpression, SourceFile, Type, TypeAssertion } from 'ts-morph';
import { arrayCallbackElements, cardArrayMembers, cardMembers, cardValuedMembers, inPlayIdMembers, rawPrintedMembers, selectorCallbacks, viewGetters,
    ViewKind, VIEWS_FILE } from './cardMembers';
import { CardValuedUse, MissingMemberReason, NoteKind } from './notes';

export type FunctionLike = ArrowFunction | FunctionExpression | FunctionDeclaration | MethodDeclaration;

/** How the codemod knows a receiver is a card (plan, step 3.2). */
export enum ReceiverTyping {

    /** The compiler types it as a card. */
    Typed = 'typed',

    /** An `any` expression from the fixed set (`context.target`, `event.card`, …), or for the report, any other `any`. */
    Untyped = 'untyped'
}

/** Why a card file is not swept. */
export enum SkipReason {
    OptedIn = 'opted in: already reads through the getter, migrated by hand',
    DelayedEffect = 'creates a delayed effect, which spans an action boundary (SC-20): migrated by hand in phase 4',
    NotACard = 'not a card implementation'
}

/**
 * How a candidate was reached: a card the engine, or card code itself, has just found in a zone, which is read
 * directly, as the card it is now (D-38, revised 2026-12-10).
 */
export enum CandidateKind {

    /**
     * The first parameter of one of the nine selector callbacks, an element of a multi-select's selection, or the card
     * an upgrade's attach condition is asked about (`context.attachTarget`).
     */
    Selector = 'selector',

    /**
     * A card that card code takes from a zone itself (F2): a zone helper's `condition`, or a callback or a loop over a
     * zone's cards.
     */
    ZoneFilter = 'zone filter'
}

export interface ICardRead {
    readonly node: PropertyAccessExpression;
    readonly member: string;
    readonly receiverText: string;
    readonly receiverTyping: ReceiverTyping;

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

    /** For a `cardValued` read: how its value is used, which its note gives as why it stays ({@link cardValuedUseOf}). */
    readonly valueUse: ICardValuedUse | null;
    readonly enclosingFunction: FunctionLike | null;

    /** The class method the read is in: `setupCardAbilities`, a helper, `setupStateWatchers`, … `null` outside any method. */
    readonly enclosingMethod: string | null;
    readonly cardStatesInScope: boolean;
}

/**
 * A member of `Card` other than `name` read on an `any` receiver outside the fixed set, which the codemod does not
 * treat as a card, or one every game object has (`name`) on a receiver in it, which may be a player (`context.target`).
 * It may be a card (`context.targets.friendlyUnit.damage`), so the report lists them for the sweep PR's review, with
 * the kind of note such a read of a card gets.
 */
export interface IUntypedRead {
    readonly node: PropertyAccessExpression;
    readonly member: string;
    readonly called: boolean;
    readonly receiverText: string;

    /**
     * The note a read of a card's member there gets: a member the views have that the codemod cannot tell is read on a
     * card (`LeftRead`), a card-valued member used as a card (handed to a system, compared, or its cards searched for
     * one), which stays on the live card whatever the receiver, a member the views do not have, or an in-play id.
     */
    readonly kind: NoteKind.LeftRead | NoteKind.CardValued | NoteKind.MissingMember | NoteKind.InPlayId;
}

/** A member of `Card` read on a candidate, which the codemod leaves as it is (D-38). Counted for the report. */
export interface ICandidateRead {
    readonly node: PropertyAccessExpression;
    readonly member: string;
    readonly candidate: CandidateKind;
}

interface IOtherLiveReadBase {

    /**
     * The read the note quotes: the member read on the card, or for the legacy last-known information, the member read
     * off it (`event.lastKnownInformation.type`), or the member that holds it where nothing is read off the struct.
     */
    readonly node: PropertyAccessExpression;
    readonly member: string;
    readonly called: boolean;
}

/** A member of `Card` the views do not have ({@link missingMembersOf}), and why, which its note says. */
export interface IMissingMemberRead extends IOtherLiveReadBase {
    readonly kind: NoteKind.MissingMember;
    readonly reason: MissingMemberReason;
}

/** The legacy last-known information. */
export interface ILegacyLkiRead extends IOtherLiveReadBase {
    readonly kind: NoteKind.LegacyLki;

    /**
     * The member that holds it (`event.lastKnownInformation`), for the note's final form, which reads the card that
     * member's event is about instead. `null` where only its type says so (`exploited` in `exploited.power`).
     */
    readonly holding: PropertyAccessExpression | null;
}

/** An in-play id. */
export interface IInPlayIdRead extends IOtherLiveReadBase {
    readonly kind: NoteKind.InPlayId;
}

/**
 * A read the codemod leaves on the live card, other than of the members it maps onto the views, that gets a note of its
 * own kind: a member of `Card` the views do not have, the legacy last-known information, or an in-play id.
 */
export type IOtherLiveRead = IMissingMemberRead | ILegacyLkiRead | IInPlayIdRead;

export interface IFileAnalysis {
    readonly sourceFile: SourceFile;
    readonly skipped: SkipReason | null;
    readonly reads: ICardRead[];
    readonly untypedReads: IUntypedRead[];
    readonly candidateReads: ICandidateRead[];

    /** The reads left on the live card with a note of their own kind, other than the card-valued members among {@link reads}. */
    readonly otherLiveReads: IOtherLiveRead[];
}

const ZONE_SOURCE_CALLS = new Set(['getArenaUnits', 'getArenaCards', 'getCardsInZone', 'getTopCardsOfDeck']);

/** Zone helpers whose filter takes a `condition`, by name. */
const ZONE_HELPER = /^(?:get|hasSome|count)\w*(?:Card|Unit|Upgrade)s?$/;
const ZONE_SOURCE_PROPERTIES = new Set(['cards', 'hand', 'discard', 'resources', 'deck']);

/** Array methods that give back some of the array's own elements, in some order: each is still the card it was. */
const SAME_CARDS_CALLS = new Set(['filter', 'slice', 'sort', 'reverse', 'toSorted', 'toReversed']);

/** The selector callbacks whose second parameter is a multi-select's selection. */
const SELECTION_CALLBACKS = new Set(['multiSelectCardCondition', 'multiSelectCondition', 'cardCondition']);
const DELAYED_EFFECT_CALLS = ['delayedCardEffect(', 'delayedPlayerEffect(', 'whenSourceLeavesPlayDelayedCardEffect('];

/** `any` receivers the codemod still treats as cards: the fixed set from the phase-0 survey (plan, step 3.2). */
const UNTYPED_RECEIVER = /^(?:\w*[cC]ontext\.target|(?:\w*[cC]ontext\.)?event\.card|card|unit|upgrade|attacker)$/;

/**
 * The legacy last-known information, which the getter replaces, by the member that holds it: an event's struct, and an
 * attack event's for its attacker and for its defenders.
 */
export enum LegacyLkiMember {
    LastKnown = 'lastKnownInformation',
    Attacker = 'attackerLastKnownInformation',
    Defenders = 'defendersLastKnownInformation'
}

/** {@link LegacyLkiMember} by name. */
const LEGACY_LKI_MEMBERS: ReadonlyMap<string, LegacyLkiMember> = new Map(Object.values(LegacyLkiMember)
    .map((member): [string, LegacyLkiMember] => [member, member]));

/** Of {@link LEGACY_LKI_MEMBERS}, those that hold an array of it, one for each defender. */
const LEGACY_LKI_ARRAY_MEMBERS: ReadonlySet<string> = new Set<string>([LegacyLkiMember.Defenders]);

/** The member that holds the legacy last-known information, by its name; `undefined` for any other. */
export function legacyLkiMemberNamed(name: string): LegacyLkiMember | undefined {
    return LEGACY_LKI_MEMBERS.get(name);
}

/**
 * The legacy last-known information by its type, for a value of it that no such member holds: the struct, as the
 * exploit cost's selected targets give it (`CostHelpers.getExploitedUnits`), and a state watcher's copy of it.
 */
const LEGACY_LKI_TYPES = new Set(['ILastKnownInformation', 'IStateWatcherLKIEntry']);

/** How an expression holds the legacy last-known information. */
enum LegacyLkiHolding {

    /** It is read off a member that holds it (`event.lastKnownInformation`), whose note quotes the read. */
    Member = 'member',

    /** Only its type says so (`exploitedUnitInformation`, an element of what `CostHelpers.getExploitedUnits` gives). */
    Type = 'type'
}

/** Array methods that look for a card among an array's cards, by identity. */
const SEARCH_CALLS = new Set(['includes', 'indexOf']);

/**
 * The uses of a card-valued member that need a card, which a reference on the view does not give until D-40 ends them:
 * on an untyped receiver too, such a read gets the card-valued note rather than another read's.
 */
const CARD_USES = new Set([CardValuedUse.System, CardValuedUse.Compared, CardValuedUse.Searched]);

/** Array methods that give back one of an array's own cards, which is still the card it was. */
const ONE_CARD_CALLS = new Set(['find', 'findLast', 'at']);

/** Array methods that give back cards: some of an array's own (`filter(…)`, …), or them and others (`concat(…)`). */
const MORE_CARDS_CALLS = new Set([...SAME_CARDS_CALLS, 'concat']);

/** Where the classes of `Card`'s hierarchy are declared, its mixins among them, and the interfaces of its kinds. */
const CARD_HIERARCHY_DIR = '/server/game/core/card/';

/** The classes every game object extends, a player as well as a card. */
const GAME_OBJECT_FILES = ['/server/game/core/GameObject.ts', '/server/game/core/GameObjectBase.ts'];

/**
 * Methods named as a change to the card or the game, or as building or registering its parts, rather than as a read
 * of its state: no view will have one, whatever it returns (`addDamage()` returns the damage it dealt).
 */
const CHANGING_METHOD = /^(?:add|remove|take|apply|build|capture|create|generate|register|resolve|setup|unpack)(?=[A-Z])/;

/**
 * Members of `Card`'s hierarchy that are the engine's machinery, not the card's state: how its implementation is found,
 * checked and set up, how its abilities are numbered and registered, and how it is described in logs.
 */
const ENGINE_MACHINERY = new Set(['toString', 'getSummary', 'trackingId', 'getImplementationId', 'hasImplementationFile', 'isImplemented',
    'overrideNotImplemented', 'cardData', 'usesLkiRegistry', 'hasStandardAbilitySetup', 'getAbilityRegistrar', 'getAbilityZonesForSide',
    'deployActionAbilityProps', 'getNextAbilityIdx', 'nextAbilityIdx', 'registeredPlayCostNames', 'asSetOrArray', 'setupLeaderBackSide',
    'setupLeaderUnitSide', 'disableWhenDefeatedCheck', 'disableOnAttackCheck', 'disableWhenPlayedCheck', 'disableWhenPlayedUsingSmuggleCheck']);

const GETTER_NAMES: ReadonlySet<string> = new Set(Object.values(viewGetters));

/** The card state getter's call, `cardStates.get…Properties(x)`. */
export function isGetterCall(node: Node | undefined): boolean {
    if (!Node.isCallExpression(node) || node.getArguments().length !== 1) {
        return false;
    }
    const callee = node.getExpression();
    return Node.isPropertyAccessExpression(callee) && GETTER_NAMES.has(callee.getName()) && callee.getExpression().getText() === 'cardStates';
}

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

/**
 * The names of an event, which has card-valued members of its own: the event of an upgrade attached has the card it is
 * attached to (`event.parentCard`).
 */
const EVENT_NAME = /(?:^e|E)vents?$/;

/**
 * The name an expression goes by: its identifier's, or its last member's, through casts, an index and a card picked out
 * of it (`events[0]` and `events.find(…)` go by `events`). `null` for anything else, such as a call.
 */
function nameOf(expression: Node): string | null {
    const inner = insideCasts(expression);
    if (Node.isIdentifier(inner)) {
        return inner.getText();
    }
    if (Node.isPropertyAccessExpression(inner)) {
        return inner.getName();
    }
    if (Node.isElementAccessExpression(inner)) {
        return nameOf(inner.getExpression());
    }
    if (!Node.isCallExpression(inner)) {
        return null;
    }
    const callee = inner.getExpression();
    return Node.isPropertyAccessExpression(callee) && ONE_CARD_CALLS.has(callee.getName()) ? nameOf(callee.getExpression()) : null;
}

/**
 * One of the cards picked out of an array of them, through the casts and parentheses around the array: `upgrades[0]`,
 * `upgrades.find(…)`, `upgrades.at(…)`. `null` where none is.
 */
export function cardPickedOutOf(cards: Node): Node | null {
    const array = outsideCasts(cards);
    const parent = array.getParent();
    if (Node.isElementAccessExpression(parent) && parent.getExpression() === array) {
        return parent;
    }
    const call = parent?.getParent();
    return Node.isPropertyAccessExpression(parent) && parent.getExpression() === array && ONE_CARD_CALLS.has(parent.getName()) &&
      Node.isCallExpression(call) && call.getExpression() === parent ? call : null;
}

/**
 * What a card-valued member is read on (`context.source` in `context.source.parentCard`), where a note's final form reads
 * the member off its view instead (`render.ts`): what its type says the card is, or `null` where it is not a card. An
 * untyped one is taken for a card, as the member it has says, unless it goes by the name of something else that has
 * such members: an event (`event.parentCard`, the card an upgrade is attached to) or the legacy last-known information
 * (`lastKnownInformation.parentCard`).
 */
export function cardKindOf(expression: Node): ReceiverKind | null {
    const type = expression.getType();
    if (type.isAny()) {
        const name = nameOf(expression);
        return name !== null && (EVENT_NAME.test(name) || LEGACY_LKI_MEMBERS.has(name)) ? null : 'card';
    }
    const card = type.getNonNullableType();
    return isCardType(card) ? receiverKindOf(card) : null;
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
export function cardStatesInScopeAt(node: Node): boolean {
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

/**
 * Whether an expression is cards that card code takes from a zone itself (F2): a zone's cards (`zone.cards`,
 * `player.getArenaUnits()`, …), some of them (`filter`, `slice`, `sort`, …), or a constant or a helper's parameter that
 * holds them.
 */
function isZoneSource(expression: Node, depth = 0): boolean {
    if (depth > 4) {
        return false;
    }
    if (Node.isCallExpression(expression)) {
        const callee = expression.getExpression();
        return Node.isPropertyAccessExpression(callee) && (ZONE_SOURCE_CALLS.has(callee.getName()) ||
          (SAME_CARDS_CALLS.has(callee.getName()) && isZoneSource(callee.getExpression(), depth + 1)));
    }
    if (Node.isPropertyAccessExpression(expression)) {
        return ZONE_SOURCE_PROPERTIES.has(expression.getName());
    }
    return holds(expression, (value) => isZoneSource(value, depth + 1));
}

/**
 * Whether an identifier holds what `test` accepts: a constant made from it, or a helper method's parameter that every
 * call passes it.
 */
function holds(expression: Node, test: (value: Node) => boolean): boolean {
    const declaration = Node.isIdentifier(expression) ? expression.getSymbol()?.getDeclarations()[0] : undefined;
    if (Node.isVariableDeclaration(declaration)) {
        const list = declaration.getParent();
        const initializer = declaration.getInitializer();
        return Node.isVariableDeclarationList(list) && list.getDeclarationKind() === VariableDeclarationKind.Const && !!initializer &&
          test(initializer);
    }
    if (Node.isParameterDeclaration(declaration)) {
        const method = declaration.getParent();
        if (Node.isMethodDeclaration(method)) {
            const passed = argumentsOfEveryCall(method, method.getParameters().indexOf(declaration));
            return !!passed && passed.every((argument) => !!argument && test(argument));
        }
    }
    return false;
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
            // a zone helper's filter, by the callee's name alone: an untyped `context` makes the parameter `any` too
            const call = parent.getParent()?.getParent();
            const callee = call && Node.isCallExpression(call) ? call.getExpression() : null;
            if (callee && Node.isPropertyAccessExpression(callee) && ZONE_HELPER.test(callee.getName())) {
                return CandidateKind.ZoneFilter;
            }
        }
        return null;
    }

    // a callback over an array: a zone's cards, or a multi-select's selection; the element is a reduction's second
    // parameter, and both of a sort's
    if (Node.isCallExpression(parent) && parent.getArguments()[0] === fn) {
        const callee = parent.getExpression();
        if (Node.isPropertyAccessExpression(callee) && arrayCallbackElements.get(callee.getName())?.includes(index)) {
            const array = callee.getExpression();
            if (isZoneSource(array)) {
                return CandidateKind.ZoneFilter;
            }
            if (isSelection(array)) {
                return CandidateKind.Selector;
            }
        }
    }
    return null;
}

/**
 * The argument in position `index` of each `this.<method>(…)` call in the method's class, or `null` when nothing calls
 * it that way. An argument a call leaves out is `undefined`.
 */
function argumentsOfEveryCall(method: MethodDeclaration, index: number): (Node | undefined)[] | null {
    const cardClass = method.getParent();
    if (!Node.isClassDeclaration(cardClass)) {
        return null;
    }
    const calls = cardClass.getDescendantsOfKind(SyntaxKind.CallExpression).filter((call) => {
        const callee = call.getExpression();
        return Node.isPropertyAccessExpression(callee) && callee.getName() === method.getName() &&
          callee.getExpression().getKind() === SyntaxKind.ThisKeyword;
    });
    return calls.length > 0 ? calls.map((call) => call.getArguments()[index]) : null;
}

/**
 * Whether an expression is the cards a multi-select has selected so far, every one a candidate too: its callback's
 * second parameter; some of them (`filter`, `slice`, …), or them and the callback's candidate (`concat`), as a
 * multi-select's condition asks about them together; or a constant or a helper's parameter that holds them.
 */
function isSelection(expression: Node, depth = 0): boolean {
    if (depth > 4) {
        return false;
    }
    if (Node.isCallExpression(expression)) {
        const callee = expression.getExpression();
        if (!Node.isPropertyAccessExpression(callee) || !isSelection(callee.getExpression(), depth + 1)) {
            return false;
        }
        return SAME_CARDS_CALLS.has(callee.getName()) || (callee.getName() === 'concat' && expression.getArguments()
            .every((argument) => isSelection(argument, depth + 1) || candidateOf(argument, depth + 1) === CandidateKind.Selector));
    }
    const declaration = Node.isIdentifier(expression) ? expression.getSymbol()?.getDeclarations()[0] : undefined;
    if (Node.isParameterDeclaration(declaration)) {
        const fn = declaration.getParent() as FunctionLike;
        const parent = fn.getParent();
        if (fn.getParameters().indexOf(declaration) === 1 && Node.isPropertyAssignment(parent) && SELECTION_CALLBACKS.has(parent.getName())) {
            return true;
        }
    }
    return holds(expression, (value) => isSelection(value, depth + 1));
}

/** Whether an expression is the context an upgrade's attach condition is given, whose `attachTarget` is a candidate. */
export function isAttachConditionContext(expression: Node): boolean {
    const declaration = Node.isIdentifier(expression) ? expression.getSymbol()?.getDeclarations()[0] : undefined;
    if (!Node.isParameterDeclaration(declaration)) {
        return false;
    }
    const fn = declaration.getParent();
    const call = fn.getParent();
    if (!(Node.isArrowFunction(fn) || Node.isFunctionExpression(fn)) || fn.getParameters()[0] !== declaration ||
      !Node.isCallExpression(call) || call.getArguments()[0] !== fn) {
        return false;
    }
    const callee = call.getExpression();
    return Node.isPropertyAccessExpression(callee) && callee.getName() === 'setAttachCondition';
}

/**
 * Whether the receiver is a candidate (D-38, F2): a parameter of a selector callback or zone filter, or of a helper
 * method that every call passes a candidate in that position, as a selector that hands its candidate to
 * `this.isValidTarget(card)` does; a card a multi-select has selected, taken from the selection by its index; an
 * element of a loop over a zone's cards or a selection; or the card an upgrade's attach condition is asked about.
 */
function candidateOf(expression: Node, depth = 0): CandidateKind | null {
    if (depth > 4) {
        return null;
    }
    // casts and parentheses leave it the card it was
    const receiver = insideCasts(expression);
    if (Node.isElementAccessExpression(receiver)) {
        return isSelection(receiver.getExpression()) ? CandidateKind.Selector : null;
    }
    if (Node.isPropertyAccessExpression(receiver)) {
        return receiver.getName() === 'attachTarget' && isAttachConditionContext(receiver.getExpression()) ? CandidateKind.Selector : null;
    }
    if (!Node.isIdentifier(receiver)) {
        return null;
    }
    const declaration = receiver.getSymbol()?.getDeclarations()[0];
    if (Node.isVariableDeclaration(declaration)) {
        const loop = declaration.getParent()?.getParent();
        if (!Node.isForOfStatement(loop)) {
            return null;
        }
        if (isZoneSource(loop.getExpression())) {
            return CandidateKind.ZoneFilter;
        }
        return isSelection(loop.getExpression()) ? CandidateKind.Selector : null;
    }
    if (!declaration || !Node.isParameterDeclaration(declaration)) {
        return null;
    }
    const fn = declaration.getParent() as FunctionLike;
    const index = fn.getParameters().indexOf(declaration);
    if (!Node.isMethodDeclaration(fn)) {
        return candidateKindOf(fn, index);
    }

    const passed = argumentsOfEveryCall(fn, index);
    if (!passed) {
        return null;
    }
    const kinds = passed.map((argument) => (argument ? candidateOf(argument, depth + 1) : null));
    return kinds.every((kind) => kind !== null) ? kinds[0] : null;
}

/**
 * The name D-38 gives a card that card code receives as its current view: its own and `Current` (`card` becomes
 * `cardCurrent`), as the lint rule for selector callbacks asks. `null` where it keeps its own (`_card`, `cardCurrent`).
 */
export function currentViewName(name: string): string | null {
    return name.startsWith('_') || (/^[a-z]\w*Current\d*$/).test(name) ? null : `${name}Current`;
}

/** Zone queries that give one card, besides one picked out of a zone's cards. */
const ONE_CARD_ZONE_QUERIES = new Set(['getTopCardOfDeck']);

/**
 * Whether an expression is an event's cards (`events[0].cards`), or some of them (`filter`, `slice`, …), which D-40
 * makes references: {@link isZoneSource} takes any `cards` for a zone's.
 */
function isEventCards(expression: Node): boolean {
    const inner = insideCasts(expression);
    if (Node.isCallExpression(inner)) {
        const callee = inner.getExpression();
        return Node.isPropertyAccessExpression(callee) && SAME_CARDS_CALLS.has(callee.getName()) && isEventCards(callee.getExpression());
    }
    return Node.isPropertyAccessExpression(inner) && inner.getName() === 'cards' && EVENT_NAME.test(nameOf(inner.getExpression()) ?? '');
}

/** Whether an expression is a card a zone query gives: `getTopCardOfDeck()`'s, or one picked out of a zone's cards (`hand[0]`). */
function isZoneQueryCard(expression: Node): boolean {
    const inner = insideCasts(expression);
    const fromZone = (cards: Node) => isZoneSource(cards) && !isEventCards(cards);
    if (Node.isElementAccessExpression(inner)) {
        return fromZone(inner.getExpression());
    }
    const callee = Node.isCallExpression(inner) ? inner.getExpression() : null;
    return Node.isPropertyAccessExpression(callee) && (ONE_CARD_ZONE_QUERIES.has(callee.getName()) ||
      (ONE_CARD_CALLS.has(callee.getName()) && fromZone(callee.getExpression())));
}

/**
 * Whether an expression is a card D-40 hands card code as its current view, which a note's final form reads directly
 * (`render.ts`), and if so the name the switches give it where the code names it (`null` keeps the code as it is): a
 * candidate (D-38, F2), or a card a zone query gives (C5), or a constant made from one (`topCardOfDeck` becomes
 * `topCardOfDeckCurrent`). `undefined` where it is neither. The engine callbacks' cards, which C5 hands over as views too,
 * are mostly untyped, and the sweep's hand notes give their final forms.
 */
export function currentViewOf(expression: Node): { readonly name: string | null } | undefined {
    const named = Node.isIdentifier(expression);
    if (candidateOf(expression) !== null || isZoneQueryCard(expression) || (named && holds(expression, isZoneQueryCard))) {
        return { name: named ? currentViewName(expression.getText()) : null };
    }
    return undefined;
}

const EQUALITY = new Set([SyntaxKind.EqualsEqualsToken, SyntaxKind.ExclamationEqualsToken, SyntaxKind.EqualsEqualsEqualsToken,
    SyntaxKind.ExclamationEqualsEqualsToken]);

/** Whether an expression reads a member that the views expose, so it can read a reference through the getter. */
function readsAViewMember(access: Node): boolean {
    return Node.isPropertyAccessExpression(access) && !access.hasQuestionDotToken() &&
      (cardMembers.has(access.getName()) || (cardValuedMembers.has(access.getName()) && readThroughUse(access) !== null));
}

/** How a caller of {@link isTruthTested} has it treat what the walk reaches, where its values differ. */
export interface ITruthTest {

    /**
     * Whether a value on the left of `&&` is only tested there, which ends the walk. `&&` gives its left on only where
     * it is falsy, so it is where that falsy value is the same after the rewrite: a card-valued member's is `null` or
     * `undefined` on the card and on the view alike, since no card is falsy. The switch's `isOneOf()` gives `false`
     * where `includes()` on a missing list gave `undefined`, so for it the walk goes on to what the `&&` gives.
     */
    readonly leftOfAndTested: boolean;

    /** Where the walk ends anywhere else, whether what it reached there uses only the truth of `child`. */
    readonly takesTruth?: (parent: Node, child: Node) => boolean;
}

/**
 * Whether only the truth of a value is used. Walks out through what gives it on unchanged (parentheses, a cast, `!` or
 * `satisfies`), and through either side of `&&` and `||` and the left of `?? false`, whose truth is then the value's,
 * to a test of it: under `!`, or the condition of `?:`, `if`, `while` or `do`. The sweep and the switch both ask it,
 * each as {@link ITruthTest} says.
 */
export function isTruthTested(value: Node, test: ITruthTest): boolean {
    let child = value;
    for (let parent = value.getParent(); parent; child = parent, parent = parent.getParent()) {
        if (isTransparentWrapper(parent)) {
            continue;
        }
        if (Node.isPrefixUnaryExpression(parent)) {
            return parent.getOperatorToken() === SyntaxKind.ExclamationToken;
        }
        if (Node.isBinaryExpression(parent)) {
            const kind = parent.getOperatorToken().getKind();
            if (kind === SyntaxKind.AmpersandAmpersandToken && test.leftOfAndTested && parent.getLeft() === child) {
                return true;
            }
            if (kind === SyntaxKind.AmpersandAmpersandToken || kind === SyntaxKind.BarBarToken ||
              (kind === SyntaxKind.QuestionQuestionToken && parent.getLeft() === child && parent.getRight().getKind() === SyntaxKind.FalseKeyword)) {
                continue;
            }
            return false;
        }
        if (Node.isConditionalExpression(parent)) {
            return parent.getCondition() === child;
        }
        if (Node.isIfStatement(parent) || Node.isWhileStatement(parent) || Node.isDoStatement(parent)) {
            return parent.getExpression() === child;
        }
        return test.takesTruth?.(parent, child) ?? false;
    }
    return false;
}

/**
 * Whether a card-valued member's value (`card.parentCard`, `card.upgrades`) is only read in turn, so that the
 * reference the view gives can take the card's place. Returns the parameters of the callbacks over it, whose reads
 * then read references, or `null` when the value is used as a card: compared with one, handed to a system or a
 * function, kept, or returned.
 *
 * Read in turn: `x.parentCard.title`, `x.upgrades.length`, `x.upgrades.some((u) => u.isShield())` (and `every`),
 * `x.upgrades.filter(…).length`, a comparison with `null` or `undefined`, a test of its truth ({@link isTruthTested}:
 * `!x.parentCard`, `x.parentCard ? … : …`, `x.parentCard && …`, also through a cast or `||`), and a card-valued member
 * of it read in turn. A callback reads its element as the codemod writes such a read too, through the getter
 * (`cardStates.getLastKnownProperties(u).isShield()`), so that a rerun reads the member as the run before it did.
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
            return uses.every((use) => isGetterCall(use.getParent()) ||
              (readsAViewMember(use.getParent()) && (use.getParent() as PropertyAccessExpression).getExpression() === use))
                ? [element]
                : null;
        }
        return null;
    }

    if (Node.isBinaryExpression(parent) && EQUALITY.has(parent.getOperatorToken().getKind())) {
        const other = parent.getLeft() === access ? parent.getRight() : parent.getLeft();
        return other.getKind() === SyntaxKind.NullKeyword || (Node.isIdentifier(other) && other.getText() === 'undefined') ? [] : null;
    }
    return isTruthTested(access, { leftOfAndTested: true }) ? [] : null;
}

/** Whether a call or `new` makes a game system: what it gives has a system's members. */
function makesSystem(call: Node): boolean {
    if (!Node.isCallExpression(call) && !Node.isNewExpression(call)) {
        return false;
    }
    const type = call.getType();
    return !!type.getProperty('generatePropertiesFromContext') && !!type.getProperty('queueGenerateEventGameSteps');
}

/** Whether a node gives the expression inside it on unchanged: parentheses, a cast, `!` or `satisfies`. */
export function isTransparentWrapper(node: Node | undefined): node is ParenthesizedExpression | AsExpression | TypeAssertion | NonNullExpression |
  SatisfiesExpression {
    return Node.isParenthesizedExpression(node) || Node.isAsExpression(node) || Node.isTypeAssertion(node) || Node.isNonNullExpression(node) ||
      Node.isSatisfiesExpression(node);
}

/** The expression a value is part of unchanged: around parentheses, a cast, `!` or `satisfies`. */
export function outsideCasts(value: Node): Node {
    let at = value;
    while (isTransparentWrapper(at.getParent())) {
        at = at.getParent();
    }
    return at;
}

/** The expression inside the parentheses, casts, `!` and `satisfies` around it. */
export function insideCasts(node: Node): Node {
    let inner = node;
    while (isTransparentWrapper(inner)) {
        inner = inner.getExpression();
    }
    return inner;
}

/** The expression inside any parentheses around it. */
export function unparenthesized(node: Node): Node {
    let inner = node;
    while (Node.isParenthesizedExpression(inner)) {
        inner = inner.getExpression();
    }
    return inner;
}

/**
 * Whether the expression around a value can give the value on as its own: a branch of `?:`, either operand of `??` or
 * `||`, or the right of `&&`. The condition of `?:` and the left of `&&` are only tested.
 */
export function passesOn(parent: Node | undefined, value: Node): boolean {
    if (Node.isConditionalExpression(parent)) {
        return parent.getCondition() !== value;
    }
    if (!Node.isBinaryExpression(parent)) {
        return false;
    }
    const kind = parent.getOperatorToken().getKind();
    return kind === SyntaxKind.QuestionQuestionToken || kind === SyntaxKind.BarBarToken ||
      (kind === SyntaxKind.AmpersandAmpersandToken && parent.getRight() === value);
}

/**
 * The call that makes the system an object literal is the properties of, given it or the properties factory that returns
 * it, from an arrow's body or a `return`. `null` when it is no system's properties.
 */
function systemTaking(object: Node): Node | null {
    let value = outsideCasts(object);
    const parent = value.getParent();
    if (Node.isReturnStatement(parent)) {
        const factory = enclosingFunctionOf(parent);
        if (!factory) {
            return null;
        }
        value = factory;
    } else if (Node.isArrowFunction(parent) && parent.getBody() === value) {
        value = parent;
    }
    const call = value.getParent();
    return (Node.isCallExpression(call) || Node.isNewExpression(call)) && call.getArguments().includes(value) && makesSystem(call) ? call : null;
}

/** How a card-valued member's value is used where it stays on the live card ({@link cardValuedUseOf}). */
export interface ICardValuedUse {
    readonly use: CardValuedUse;

    /** For one handed to a system: where the call that makes the system starts, which tells two systems apart. */
    readonly system: number | null;

    /**
     * Whether its value is cards where it is used, not a card: an array member's, unless one of them is picked out of it
     * (`find(…)`, `at(…)`, `[0]`), and any member's in an array.
     */
    readonly cards: boolean;

    /**
     * Where its value is used, after what hands it on: what a member read on it there has as its receiver
     * (`context.source.upgrades[0]` in `context.source.upgrades[0].title`), and the getter as its argument once a
     * run has rewritten that read.
     */
    readonly usedAs: { readonly start: number; readonly end: number };
}

/**
 * How a card-valued member's value is used where {@link readThroughUse} finds it used as a card, followed through what
 * hands it on unchanged: parentheses, a cast, `!` or `satisfies`, what {@link passesOn} it, an array, some or one of
 * its own cards (`filter(…)`, `find(…)`, `[0]`, …), or cards that include it (`concat(…)`, given it or called on it).
 * For a system's property, also the system; and where the value is used, which a read of a card picked out of it
 * (`context.source.upgrades[0].title`) has as its receiver, so that its note quotes the member, as the getter's
 * argument does once that read is rewritten.
 */
export function cardValuedUseOf(access: PropertyAccessExpression): ICardValuedUse {
    let value: Node = access;
    let cards = cardArrayMembers.has(access.getName());
    const used = (use: CardValuedUse, system: number | null = null): ICardValuedUse => ({
        use, system, cards, usedAs: { start: value.getStart(), end: value.getEnd() }
    });
    for (let parent = value.getParent(); parent; parent = value.getParent()) {
        if (isTransparentWrapper(parent) || Node.isSpreadElement(parent) || passesOn(parent, value)) {
            value = parent;
            continue;
        }
        if (Node.isArrayLiteralExpression(parent) || (Node.isElementAccessExpression(parent) && parent.getExpression() === value)) {
            cards = Node.isArrayLiteralExpression(parent);
            value = parent;
            continue;
        }
        if (Node.isBinaryExpression(parent)) {
            return used(EQUALITY.has(parent.getOperatorToken().getKind()) ? CardValuedUse.Compared : CardValuedUse.Other);
        }
        if (Node.isPropertyAccessExpression(parent) && parent.getExpression() === value) {
            const call = parent.getParent();
            const name = parent.getName();
            if (!Node.isCallExpression(call) || call.getExpression() !== parent) {
                return used(CardValuedUse.Other);
            }
            if (SEARCH_CALLS.has(name)) {
                return used(CardValuedUse.Searched);
            }
            if (ONE_CARD_CALLS.has(name) || MORE_CARDS_CALLS.has(name)) {
                cards &&= MORE_CARDS_CALLS.has(name);
                value = call;
                continue;
            }
            return used(CardValuedUse.Other);
        }
        if (Node.isCallExpression(parent) && parent.getArguments().includes(value)) {
            if (isGetterCall(parent)) {
                return used(CardValuedUse.Getter);
            }
            const callee = parent.getExpression();
            const name = Node.isPropertyAccessExpression(callee) ? callee.getName() : null;

            // cards given with others (`concat(…)`): its cards are among those the call gives
            if (MORE_CARDS_CALLS.has(name)) {
                cards = true;
                value = parent;
                continue;
            }
            return used(SEARCH_CALLS.has(name) ? CardValuedUse.Compared : CardValuedUse.Other);
        }
        if (Node.isPropertyAssignment(parent) && parent.getInitializer() === value) {
            const system = systemTaking(parent.getParent());
            return system ? used(CardValuedUse.System, system.getStart()) : used(CardValuedUse.Other);
        }
        if (Node.isVariableDeclaration(parent) && parent.getInitializer() === value) {
            return used(CardValuedUse.Kept);
        }
        return used(CardValuedUse.Other);
    }
    return used(CardValuedUse.Other);
}

/** The members of `Card` the views do not have, by name, for each project the codemod loads. */
const missingMembersByProject = new WeakMap<Project, ReadonlySet<string>>();

/**
 * The members of `Card` the views do not have, by name: those the classes of its hierarchy declare (its mixins among
 * them), less those the codemod maps onto the views or notes as in-play ids, the names the views declare (the raw
 * printed fields among them, which {@link unmappedReadOf} notes on their own), what every game object has (`isCard()`,
 * `getShortSummary()`, `id`), the engine's machinery ({@link ENGINE_MACHINERY}) and the backing fields (`_title`), whose
 * read is no read of a card's state, and the mutators, which no view will have: a method whose every declaration
 * returns nothing (`moveTo()`, `exhaust()`) or is named as a change ({@link CHANGING_METHOD}: `addDamage()`).
 */
export function missingMembersOf(project: Project): ReadonlySet<string> {
    const known = missingMembersByProject.get(project);
    if (known) {
        return known;
    }
    const files = project.getSourceFiles();
    const namesIn = (file: SourceFile) => file.getDescendants().filter((node) => Node.isClassDeclaration(node) || Node.isClassExpression(node) ||
      Node.isInterfaceDeclaration(node))
        .flatMap((declaration) => (declaration.getMembers() as Node[]).filter((member) => !(Node.isStaticable(member) && member.isStatic())))
        .map((member) => (Node.isPropertyNamed(member) ? member.getName() : null))
        .filter((name) => name !== null);
    const excluded = new Set([...cardMembers.keys(), ...cardValuedMembers, ...inPlayIdMembers, ...ENGINE_MACHINERY,
        ...files.filter((file) => file.getFilePath().endsWith(`/${VIEWS_FILE}`) || GAME_OBJECT_FILES.some((name) => file.getFilePath().endsWith(name)))
            .flatMap(namesIn)]);

    const declarations = new Map<string, Node[]>();
    for (const file of files.filter((candidate) => candidate.getFilePath().includes(CARD_HIERARCHY_DIR))) {
        for (const cardClass of file.getDescendants().filter((node) => Node.isClassDeclaration(node) || Node.isClassExpression(node))) {
            for (const member of cardClass.getMembers()) {
                const name = Node.isPropertyNamed(member) ? member.getName() : null;
                if (name && !name.startsWith('_') && !(Node.isStaticable(member) && member.isStatic()) && !excluded.has(name)) {
                    declarations.set(name, [...(declarations.get(name) ?? []), member]);
                }
            }
        }
    }
    const mutator = (member: Node) => Node.isMethodDeclaration(member) && (member.getReturnType().isVoid() || CHANGING_METHOD.test(member.getName()));
    const missing = new Set([...declarations].filter(([, members]) => !members.every(mutator)).map(([name]) => name));
    missingMembersByProject.set(project, missing);
    return missing;
}

/** A read of a card's member that the codemod does not map onto the views but notes, and how. */
type UnmappedRead = Pick<IMissingMemberRead, 'kind' | 'reason'> | { readonly kind: NoteKind.InPlayId };

/**
 * What a read of a member the codemod does not map onto the views is, on a card: an in-play id, a member the views do
 * not have ({@link missingMembersOf}), or one of the raw printed fields, which the views have only after overrides. On a
 * typed card the member must be the card's, declared in its hierarchy: not a helper of the card's own class. On an
 * untyped receiver its name is enough. `null` for anything else, which is no read of the card's state.
 */
function unmappedReadOf(node: PropertyAccessExpression, receiverTyping: ReceiverTyping, receiverType: Type): UnmappedRead | null {
    const member = node.getName();
    if (inPlayIdMembers.has(member)) {
        return { kind: NoteKind.InPlayId };
    }
    const raw = rawPrintedMembers.has(member);
    if (!raw && !missingMembersOf(node.getProject()).has(member)) {
        return null;
    }
    const declarations = receiverTyping === ReceiverTyping.Typed ? (receiverType.getProperty(member)?.getDeclarations() ?? []) : null;
    if (declarations && !declarations.some((declaration) => declaration.getSourceFile().getFilePath()
        .includes(CARD_HIERARCHY_DIR))) {
        return null;
    }
    return { kind: NoteKind.MissingMember, reason: raw ? MissingMemberReason.BeforeOverrides : MissingMemberReason.Absent };
}

/** The names of the legacy last-known information's members, by its types ({@link LEGACY_LKI_TYPES}), for each project. */
const legacyLkiStructMembersByProject = new WeakMap<Project, ReadonlySet<string>>();

function legacyLkiStructMembersOf(project: Project): ReadonlySet<string> {
    let names = legacyLkiStructMembersByProject.get(project);
    if (!names) {
        names = new Set(project.getSourceFiles().flatMap((file) => file.getInterfaces())
            .filter((declaration) => LEGACY_LKI_TYPES.has(declaration.getName()))
            .flatMap((declaration) => declaration.getProperties().map((property) => property.getName())));
        legacyLkiStructMembersByProject.set(project, names);
    }
    return names;
}

/**
 * How the receiver of a member read holds the legacy last-known information, through casts and an index into an array
 * of it: by a member that holds it, or by its type alone, which is looked at only for a member the struct has. `null`
 * where it does not.
 */
function legacyLkiHolding(node: PropertyAccessExpression): LegacyLkiHolding | null {
    const receiver = node.getExpression();
    let inner = insideCasts(receiver);
    while (Node.isElementAccessExpression(inner)) {
        inner = insideCasts(inner.getExpression());
    }
    if (Node.isPropertyAccessExpression(inner) && LEGACY_LKI_MEMBERS.has(inner.getName())) {
        return LegacyLkiHolding.Member;
    }
    if (!legacyLkiStructMembersOf(node.getProject()).has(node.getName())) {
        return null;
    }
    const struct = receiver.getType().getNonNullableType();
    return LEGACY_LKI_TYPES.has(struct.getAliasSymbol()?.getName() ?? struct.getSymbol()?.getName() ?? '') ? LegacyLkiHolding.Type : null;
}

/**
 * A read of the legacy last-known information by the member that holds it, as its note quotes it: the member read off
 * the struct (`event.lastKnownInformation.type`, `event.defendersLastKnownInformation[0].power`), or the member that
 * holds it where nothing is read off the struct, as where a method of the array of it is called
 * (`event.defendersLastKnownInformation.map(…)`).
 */
function legacyLkiRead(access: PropertyAccessExpression): ILegacyLkiRead {
    let struct = outsideCasts(access);
    let indexed = false;
    for (let parent = struct.getParent(); Node.isElementAccessExpression(parent) && parent.getExpression() === struct; parent = struct.getParent()) {
        struct = outsideCasts(parent);
        indexed = true;
    }
    const parent = struct.getParent();
    const readOffStruct = Node.isPropertyAccessExpression(parent) && parent.getExpression() === struct &&
      (indexed || !LEGACY_LKI_ARRAY_MEMBERS.has(access.getName()));
    const node = readOffStruct ? parent : access;
    const call = node.getParent();
    return { kind: NoteKind.LegacyLki, node, member: node.getName(), called: Node.isCallExpression(call) && call.getExpression() === node, holding: access };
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
        return { sourceFile, skipped, reads: [], untypedReads: [], candidateReads: [], otherLiveReads: [] };
    }

    const reads: ICardRead[] = [];
    const untypedReads: IUntypedRead[] = [];
    const candidateReads: ICandidateRead[] = [];
    const otherLiveReads: IOtherLiveRead[] = [];
    const missingMembers = missingMembersOf(sourceFile.getProject());
    for (const node of sourceFile.getDescendantsOfKind(SyntaxKind.PropertyAccessExpression)) {
        const member = node.getName();
        const parent = node.getParent();
        const called = Node.isCallExpression(parent) && parent.getExpression() === node;

        // the legacy last-known information, on whatever has it: the member that holds it, whose note quotes the member
        // read off it, or a member read off a value of its type; neither is a card's
        if (LEGACY_LKI_MEMBERS.has(member)) {
            if (!isWrite(node)) {
                otherLiveReads.push(legacyLkiRead(node));
            }
            continue;
        }
        const legacy = legacyLkiHolding(node);
        if (legacy !== null) {
            if (legacy === LegacyLkiHolding.Type && !isWrite(node)) {
                otherLiveReads.push({ kind: NoteKind.LegacyLki, node, member, called, holding: null });
            }
            continue;
        }

        const known = cardMembers.get(member);
        if (!known && !cardValuedMembers.has(member) && !inPlayIdMembers.has(member) && !rawPrintedMembers.has(member) && !missingMembers.has(member)) {
            continue;
        }

        const receiver = node.getExpression();
        const receiverType = receiver.getType();
        let receiverTyping: ReceiverTyping;
        if (receiverType.isAny()) {
            receiverTyping = ReceiverTyping.Untyped;
        } else if (isCardType(receiverType)) {
            receiverTyping = ReceiverTyping.Typed;
        } else {
            continue;
        }
        // an unmapped member on `super` is the engine's own machinery, which a card class calls as it overrides it
        const mapped = !!known || cardValuedMembers.has(member);
        if (isWrite(node) || (!mapped && receiver.getKind() === SyntaxKind.SuperKeyword)) {
            continue;
        }

        // a candidate, typed or not, is read directly, as the card it is now (D-38): left as it is
        const candidate = candidateOf(receiver);
        if (candidate) {
            if (mapped) {
                candidateReads.push({ node, member, candidate });
            }
            continue;
        }

        // a member the views do not have, such as an in-play id, stays on the live card with a note of its own kind
        const unmapped = mapped ? null : unmappedReadOf(node, receiverTyping, receiverType);
        if (receiverTyping === ReceiverTyping.Untyped && !UNTYPED_RECEIVER.test(receiver.getText())) {
            if ((mapped && !known?.everyObjectHasIt) || unmapped) {
                const usedAsCard = cardValuedMembers.has(member) && readThroughUse(node) === null && CARD_USES.has(cardValuedUseOf(node).use);
                untypedReads.push({ node, member, called, receiverText: receiver.getText(), kind: unmapped?.kind ?? (usedAsCard ? NoteKind.CardValued : NoteKind.LeftRead) });
            }
            continue;
        }

        // a member every game object has may be a player's on an untyped receiver from the fixed set too (a chosen
        // player's `context.target.name`): it stays as it is, and the report lists it as a read outside the set
        if (receiverTyping === ReceiverTyping.Untyped && known?.everyObjectHasIt) {
            untypedReads.push({ node, member, called, receiverText: receiver.getText(), kind: NoteKind.LeftRead });
            continue;
        }
        if (!mapped) {
            if (unmapped) {
                otherLiveReads.push({ ...unmapped, node, member, called });
            }
            continue;
        }

        // a card-valued member is read through the view when its value is only read in turn (its reference then
        // goes to the getter); otherwise it stays on the live card
        const elementParameters = known ? [] : readThroughUse(node);
        let view: ViewKind | 'cardValued';
        if (elementParameters === null) {
            view = 'cardValued';
        } else if (known?.presence) {
            view = ViewKind.Current;
        } else {
            view = ViewKind.LastKnown;
        }

        reads.push({
            node,
            member,
            receiverText: receiver.getText(),
            receiverTyping,
            receiverKind: receiverTyping === ReceiverTyping.Untyped ? 'card' : receiverKindOf(receiverType),
            called,
            cardValued: !known,
            elementParameters: elementParameters ?? [],
            view,
            valueUse: view === 'cardValued' ? cardValuedUseOf(node) : null,
            enclosingFunction: enclosingFunctionOf(node),
            enclosingMethod: enclosingMethodName(node),
            cardStatesInScope: cardStatesInScopeAt(node)
        });
    }

    return { sourceFile, skipped: null, reads, untypedReads, candidateReads, otherLiveReads };
}

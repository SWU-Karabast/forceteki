/**
 * A card found in a zone is read as it is now (D-38, decided 2026-12-03).
 *
 * The candidate a selector callback is asked about, and a card that card code takes from a zone itself (F2), is read
 * with `cardStates.getCurrentProperties(card)`. The card itself stays a `Card`, as everywhere else in card code: what
 * says which moment a read answers about is the call, and this rule requires the right one. Reading the candidate's
 * members directly, or through `getLastKnownProperties`, would answer from the record of a card that left play
 * earlier in the same action: a pilot as the upgrade he was, a Clone as the unit it copied.
 *
 * A candidate is:
 * - the first parameter of a selector callback: `cardCondition`, `matchTarget`, `attackerCondition`,
 *   `multiSelectCardCondition`, `attachTargetCondition`, `targetCondition`, `shouldCardHaveDamageModification`,
 *   `multiSelectCondition`; and each card a multi-select has selected so far (the cards in its second parameter);
 * - the first parameter of a zone helper's `condition` (`getArenaUnits({ condition })`, `hasSomeArenaUnit`, …);
 * - the first parameter of a callback over a zone's cards: `getArenaUnits()`, `getCardsInZone()`,
 *   `getTopCardsOfDeck()`, a zone's `cards`, a player's `hand`, `discard`, `resources` or `deck`;
 * - a parameter of one of the card's own methods that every `this.method(…)` call passes a candidate to, as a
 *   selector that hands its candidate to `this.isValidTarget(card)` does.
 *
 * A card-valued member (`parentCard`, `parentUnit`, `upgrades`, `capturedUnits`) is a read like any other when its
 * value is only read in turn: `card.parentCard.title`, `card.upgrades.length`, `card.upgrades.some((u) => u.isShield())`.
 * The view gives a reference there, and each read of it goes through the getter. One whose value is used as a card
 * (compared with a card, handed to a system or a function) stays on the live card, because systems take cards (plan,
 * step 3.2, F7), and then so does every card-valued member read on the same candidate in the same function. Passing
 * the candidate on and comparing it are not reads.
 *
 * Temporarily, during the migration, a check that narrows the candidate's type (`card.isUnit()`, …) may stay on the
 * live card when the candidate is also used there in a way that needs it narrowed; see `needsLiveCard` below.
 *
 * The codemod in `scripts/lki-codemod` uses the same definitions, so the two agree on what a candidate is and on
 * which card-valued reads go through the view (`readThroughUse` in its `analysis.ts`).
 */

const SELECTOR_CALLBACKS = new Set([
    'cardCondition', 'matchTarget', 'attackerCondition', 'multiSelectCardCondition', 'attachTargetCondition',
    'targetCondition', 'shouldCardHaveDamageModification', 'multiSelectCondition'
]);

/** Selector callbacks whose second parameter is the cards selected so far. */
const SELECTION_CALLBACKS = new Set(['multiSelectCardCondition', 'multiSelectCondition', 'cardCondition']);

/** Zone helpers whose filter takes a `condition`: `getArenaUnits`, `hasSomeArenaUnit`, `getInPlayCards`, … */
const ZONE_HELPER = /^(?:get|hasSome|count)\w*(?:Card|Unit|Upgrade)s?$/;

const ZONE_SOURCE_CALLS = new Set(['getArenaUnits', 'getArenaCards', 'getCardsInZone', 'getTopCardsOfDeck']);
const ZONE_SOURCE_PROPERTIES = new Set(['cards', 'hand', 'discard', 'resources', 'deck']);
const ARRAY_CALLBACK_METHODS = new Set(['filter', 'some', 'every', 'find', 'findIndex', 'findLast', 'map', 'forEach', 'flatMap', 'reduce', 'sort']);

/** How many methods deep a candidate is followed, as far as the codemod follows it. */
const MAX_HELPER_DEPTH = 5;

/** The members of `Card` that the card state views expose (`scripts/lki-codemod/cardMembers.ts`). */
const CARD_MEMBERS = new Set([
    'title', 'subtitle', 'type', 'getType', 'controller', 'owner', 'traits', 'aspects', 'keywords', 'unique', 'cost',
    'printedCost', 'hasCost', 'hasSomeTrait', 'hasEveryTrait', 'hasSomeAspect', 'hasEveryAspect', 'hasSomeKeyword',
    'getNumericKeywordTotal', 'isUnit', 'isUpgrade', 'isBase', 'canBeExhausted', 'canBeDamaged', 'canBeInPlay', 'isEvent',
    'isLeader', 'isLeaderUnit', 'isNonLeaderUnit', 'isToken', 'isTokenUnit', 'isTokenUpgrade', 'isShield', 'isExperience',
    'isAdvantage', 'isWeakness', 'isCreditToken', 'isForceToken', 'exhausted', 'damage', 'remainingHp', 'getHp',
    'isUpgraded', 'getPrintedPower', 'getPrintedHp', 'defaultArena', 'getPower', 'hasShield', 'hasExperience',
    'hasWeakness', 'printedUpgradePower', 'printedUpgradeHp', 'zoneName', 'zone', 'isInPlay', 'isAttached', 'isResource',
    'isAttacking', 'isDefending', 'activeAttack'
]);

/** Members whose value is a card or cards, and those that are arrays of cards (`scripts/lki-codemod/cardMembers.ts`). */
const CARD_VALUED_MEMBERS = new Set(['upgrades', 'capturedUnits', 'parentCard', 'parentUnit']);
const CARD_ARRAY_MEMBERS = new Set(['upgrades', 'capturedUnits']);

/** Checks on `Card` that narrow its type (`narrowingChecks` in `scripts/lki-codemod/cardMembers.ts`). */
const NARROWING_CHECKS = new Set(['isUnit', 'isUpgrade', 'isBase', 'isEvent', 'isLeader', 'isLeaderUnit', 'isNonLeaderUnit',
    'isToken', 'isTokenUnit', 'isTokenUpgrade', 'isShield', 'isExperience', 'isAdvantage', 'isWeakness', 'isCreditToken',
    'isForceToken', 'canBeExhausted', 'canBeDamaged', 'canBeInPlay', 'hasCost', 'isInPlay', 'isAttached']);

/** The card state getter's methods: handing the candidate to one is not using it as a card. */
const GETTER_METHODS = new Set(['getCurrentProperties', 'getLastKnownProperties', 'getIdentity']);

const EQUALITY = new Set(['==', '!=', '===', '!==']);

const propertyName = (node) => (node && !node.computed && node.type === 'MemberExpression' && node.property.type === 'Identifier'
    ? node.property.name
    : null);

const keyName = (property) => (property.key.type === 'Identifier' ? property.key.name : null);

function isZoneSource(node) {
    if (node.type === 'CallExpression') {
        return ZONE_SOURCE_CALLS.has(propertyName(node.callee));
    }
    return ZONE_SOURCE_PROPERTIES.has(propertyName(node));
}

function enclosingClass(node) {
    for (let ancestor = node.parent; ancestor; ancestor = ancestor.parent) {
        if (ancestor.type === 'ClassBody') {
            return ancestor.parent;
        }
    }
    return null;
}

/** @type {import('eslint').Rule.RuleModule} */
export default {
    meta: {
        type: 'problem',
        docs: {
            description: 'Read a card found in a zone, a selector\'s candidate, with cardStates.getCurrentProperties (D-38).'
        },
        messages: {
            directRead: '`{{name}}` is a card found in a zone, so read it as it is now: `cardStates.getCurrentProperties({{name}}).{{member}}` (D-38).',
            lastKnown: '`{{name}}` is a card found in a zone, so read it as it is now: `cardStates.getCurrentProperties({{name}})`, not `getLastKnownProperties` (D-38).'
        },
        schema: []
    },
    create(context) {
        const sourceCode = context.sourceCode;

        /** The candidate parameters (their identifiers), each with the function it is a parameter of. */
        const candidates = new Map();
        /** Parameters that hold a multi-select's selection: each card in one is a candidate. */
        const selections = new Set();
        /** The classes' methods and the `this.method(…)` calls in them, to follow a candidate into a helper. */
        const methods = [];
        const thisCalls = [];

        /** The parameter (its identifier) that a name refers to, or null if it refers to anything else. */
        function parameterOf(identifier) {
            for (let scope = sourceCode.getScope(identifier); scope; scope = scope.upper) {
                const variable = scope.set.get(identifier.name);
                if (variable) {
                    const definition = variable.defs[0];
                    return definition?.type === 'Parameter' ? definition.name : null;
                }
            }
            return null;
        }

        function addCandidate(param, fn) {
            if (param?.type === 'Identifier') {
                candidates.set(param, fn);
            }
        }

        function onFunction(fn) {
            const parent = fn.parent;
            if (parent.type === 'Property' && parent.value === fn) {
                const key = keyName(parent);
                if (SELECTOR_CALLBACKS.has(key)) {
                    addCandidate(fn.params[0], fn);
                    if (SELECTION_CALLBACKS.has(key) && fn.params[1]?.type === 'Identifier') {
                        selections.add(fn.params[1]);
                    }
                } else if (key === 'condition') {
                    const call = parent.parent?.parent;
                    if (call?.type === 'CallExpression' && ZONE_HELPER.test(propertyName(call.callee) ?? '')) {
                        addCandidate(fn.params[0], fn);
                    }
                }
            } else if (parent.type === 'CallExpression' && parent.arguments[0] === fn && ARRAY_CALLBACK_METHODS.has(propertyName(parent.callee))) {
                // an enclosing selector is entered first, so its selection parameter is known by now
                const array = parent.callee.object;
                if (isZoneSource(array) || (array.type === 'Identifier' && selections.has(parameterOf(array)))) {
                    addCandidate(fn.params[0], fn);
                }
            } else if (parent.type === 'MethodDefinition' && parent.value === fn && !parent.computed && parent.key.type === 'Identifier') {
                methods.push({ cardClass: enclosingClass(parent), name: parent.key.name, fn });
            }
        }

        function onCall(call) {
            const name = propertyName(call.callee);
            if (name && call.callee.object.type === 'ThisExpression') {
                thisCalls.push({ cardClass: enclosingClass(call), name, args: call.arguments });
            }
        }

        /** A method's parameter is a candidate when every call of the method passes a candidate in its place. */
        function followIntoMethods() {
            for (let depth = 0; depth < MAX_HELPER_DEPTH; depth++) {
                let added = false;
                for (const { cardClass, name, fn } of methods) {
                    const calls = thisCalls.filter((call) => call.cardClass === cardClass && call.name === name);
                    if (calls.length === 0) {
                        continue;
                    }
                    fn.params.forEach((param, index) => {
                        if (param.type === 'Identifier' && !candidates.has(param) && calls.every((call) =>
                            call.args[index]?.type === 'Identifier' && candidates.has(parameterOf(call.args[index])))) {
                            candidates.set(param, fn);
                            added = true;
                        }
                    });
                }
                if (!added) {
                    return;
                }
            }
        }

        /** Whether a member read is of a member the views expose, so that it can read a reference through the getter. */
        function readsAViewMember(node) {
            const name = propertyName(node);
            return !node.optional && (CARD_MEMBERS.has(name) || (CARD_VALUED_MEMBERS.has(name) && isReadThrough(node)));
        }

        /**
         * Whether a card-valued member's value is only read in turn, so that the view's reference can take the card's
         * place: `x.parentCard.title`, `x.upgrades.length`, `x.upgrades.some((u) => u.isShield())` (and `every`),
         * `x.upgrades.filter(…).length`, a comparison with `null` or `undefined`, `!x.parentCard`, and a card-valued member
         * of it read in turn. The same definition as `readThroughUse` in `scripts/lki-codemod/analysis.ts`.
         */
        function isReadThrough(access) {
            if (access.optional) {
                return false;
            }
            const isArray = CARD_ARRAY_MEMBERS.has(propertyName(access));
            const parent = access.parent;

            if (parent.type === 'MemberExpression' && parent.object === access) {
                const name = propertyName(parent);
                if (parent.optional || !name) {
                    return false;
                }
                if (!isArray && CARD_MEMBERS.has(name)) {
                    return true;
                }
                if (!isArray && CARD_VALUED_MEMBERS.has(name)) {
                    return isReadThrough(parent);
                }
                if (isArray && name === 'length') {
                    return true;
                }
                if (isArray && (name === 'some' || name === 'every' || name === 'filter')) {
                    const call = parent.parent;
                    if (call.type !== 'CallExpression' || call.callee !== parent || call.arguments.length !== 1) {
                        return false;
                    }
                    // `filter` gives cards back: only its count is a read
                    const after = call.parent;
                    if (name === 'filter' && !(after.type === 'MemberExpression' && after.object === call && propertyName(after) === 'length')) {
                        return false;
                    }
                    const callback = call.arguments[0];
                    if (callback.type !== 'ArrowFunctionExpression' && callback.type !== 'FunctionExpression') {
                        return false;
                    }
                    const [element, ...others] = callback.params;
                    if (others.length > 0 || element?.type !== 'Identifier' || element.typeAnnotation) {
                        return false;
                    }
                    const variable = sourceCode.getDeclaredVariables(callback).find((declared) => declared.name === element.name);
                    return (variable?.references ?? []).every((reference) => {
                        const use = reference.identifier.parent;
                        return use.type === 'MemberExpression' && use.object === reference.identifier && readsAViewMember(use);
                    });
                }
                return false;
            }

            if (parent.type === 'BinaryExpression' && EQUALITY.has(parent.operator)) {
                const other = parent.left === access ? parent.right : parent.left;
                return (other.type === 'Literal' && other.value === null) || (other.type === 'Identifier' && other.name === 'undefined');
            }
            return parent.type === 'UnaryExpression' && parent.operator === '!';
        }

        function reportReads(param, fn) {
            const variable = sourceCode.getDeclaredVariables(fn).find((declared) => declared.name === param.name);
            const references = (variable?.references ?? []).map((reference) => reference.identifier);
            const memberOf = (node) => (node.parent.type === 'MemberExpression' && node.parent.object === node ? node.parent : null);

            // One card-valued member used as a card keeps every card-valued member read on the candidate in this
            // function on the live card, as the codemod leaves them.
            const cardValued = references.map(memberOf).filter((member) => member && CARD_VALUED_MEMBERS.has(propertyName(member)));
            const cardValuedLive = cardValued.some((member) => !isReadThrough(member));

            // LKI migration, temporary: a check that narrows the candidate stays on the live card when the candidate is
            // also used there in a way that may need it narrowed, as the codemod leaves such a guard: a card-valued
            // member used as a card, the candidate handed to a function, or a member the views do not have. The
            // codemod notes each one it keeps; phase 4 moves the checks onto the view and this allowance goes
            // (long-term-project-docs/lki-migration-guide.md, "Checks kept on the live card").
            const needsLiveCard = cardValuedLive || references.some((node) => {
                const member = memberOf(node);
                if (member) {
                    const name = propertyName(member);
                    return name !== null && !CARD_MEMBERS.has(name) && !CARD_VALUED_MEMBERS.has(name);
                }
                const parent = node.parent;
                return parent.type === 'CallExpression' && parent.arguments.includes(node) && !GETTER_METHODS.has(propertyName(parent.callee));
            });

            for (const node of references) {
                const parent = node.parent;
                const member = memberOf(node);
                const name = propertyName(member);
                const read = CARD_MEMBERS.has(name) ? !(needsLiveCard && NARROWING_CHECKS.has(name)) : CARD_VALUED_MEMBERS.has(name) && !cardValuedLive;
                if (read) {
                    context.report({ node: member, messageId: 'directRead', data: { name: param.name, member: name } });
                } else if (parent.type === 'CallExpression' && parent.arguments.includes(node) &&
                  propertyName(parent.callee) === 'getLastKnownProperties') {
                    context.report({ node: parent, messageId: 'lastKnown', data: { name: param.name } });
                }
            }
        }

        return {
            'ArrowFunctionExpression': onFunction,
            'FunctionExpression': onFunction,
            'CallExpression': onCall,
            'Program:exit'() {
                followIntoMethods();
                candidates.forEach((fn, param) => reportReads(param, fn));
            }
        };
    }
};

/**
 * Name a selector's candidate for what it is: the card's current view (D-38).
 *
 * The engine hands a selector callback the candidate's current view, which answers about the card as it is now and
 * is not the card itself: it is compared with `is()` or `isOneOf()`, not `===`, and is handed on as `.ref`. Naming
 * the parameter for its card and `Current` (`cardCurrent`, `unitCurrent`), as the codemod names a local holding a
 * current view, keeps that visible where it is read, and lets `no-lki-view-identity` find the comparisons that would
 * never be true.
 *
 * Flags the first parameter of a selector callback unless its name ends with `Current` (and a number, if any), or
 * starts with `_` (unused). A destructured candidate is flagged too, since it has no name to show what it is.
 *
 * The selector callbacks are the ones the LKI codemod treats as such (`selectorCallbacks` in
 * `scripts/lki-codemod/cardMembers.ts`); keep the two lists the same.
 *
 * LKI migration, temporary: the codemod is deleted once the migration is complete, and this list is then the only
 * one; see "Coming next" in long-term-project-docs/lki-migration-guide.md.
 * Final form: deleted at C13, with the sentence above that names the codemod's list; `SELECTOR_CALLBACKS` is then the only list.
 */

const SELECTOR_CALLBACKS = new Set([
    'cardCondition', 'matchTarget', 'attackerCondition', 'multiSelectCardCondition', 'attachTargetCondition',
    'targetCondition', 'shouldCardHaveDamageModification', 'multiSelectCondition', 'match'
]);

const CURRENT_NAME = /^[a-z]\w*Current\d*$/;

function keyName(property) {
    if (!property.computed && property.key.type === 'Identifier') {
        return property.key.name;
    }
    if (property.key.type === 'Literal' && typeof property.key.value === 'string') {
        return property.key.value;
    }
    return null;
}

/** The candidate parameter: the first one, after a TypeScript `this` parameter. */
function candidateParameter(fn) {
    const params = fn.params[0]?.type === 'Identifier' && fn.params[0].name === 'this' ? fn.params.slice(1) : fn.params;
    const param = params[0];
    return param?.type === 'AssignmentPattern' ? param.left : param;
}

function suggestedName(name) {
    return name + 'Current';
}

/** @type {import('eslint').Rule.RuleModule} */
export default {
    meta: {
        type: 'suggestion',
        docs: {
            description: 'Name a selector callback\'s candidate `…Current`: it is the card\'s current view, not the card (D-38).'
        },
        messages: {
            name: 'Name the candidate `{{suggestion}}`: a selector callback is handed the card\'s current view, not the card. Compare it with `is()` or `isOneOf()` and hand it on as `.ref` (D-38).',
            destructured: 'Name the candidate (`cardCurrent`) rather than destructuring it: a selector callback is handed the card\'s current view, not the card, and its name shows that where it is read (D-38).'
        },
        schema: []
    },
    create(context) {
        function check(fn) {
            const parent = fn.parent;
            if (parent?.type !== 'Property' || parent.value !== fn || !SELECTOR_CALLBACKS.has(keyName(parent))) {
                return;
            }

            const param = candidateParameter(fn);
            if (param == null) {
                return;
            }
            if (param.type !== 'Identifier') {
                context.report({ node: param, messageId: 'destructured' });
                return;
            }
            if (!CURRENT_NAME.test(param.name) && !param.name.startsWith('_')) {
                context.report({ node: param, messageId: 'name', data: { suggestion: suggestedName(param.name) } });
            }
        }

        return {
            ArrowFunctionExpression: check,
            FunctionExpression: check
        };
    }
};

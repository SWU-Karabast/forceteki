/**
 * Compare a view by copy, not by identity (D-38).
 *
 * A view answers about a card at one moment, as it is now or as it was last known; it is not the card. `===` between
 * a view and a card is never true, and between two views only when they are the same object, so a comparison written
 * that way is wrong however it reads. `cardCurrent.is(other)` asks whether a view, a reference or a card names the
 * same copy of a card as `cardCurrent`, and `cardCurrent.isOneOf(others)` asks it of a list or a set. Both views
 * have them.
 *
 * In card code a name that ends with `Current` or `Lki` (and a number, if any) holds a view: a selector's candidate
 * (`lki-candidate-name`), or a local holding what `getCurrentProperties` or `getLastKnownProperties` returned
 * (`sourceCardCurrent`, `cardLki`). Flags such a name as an operand of `===`, `!==`, `==` or `!=`, or as the argument
 * of `includes`, `indexOf`, `lastIndexOf` or `has`. A comparison with a literal, `undefined` or an enum member
 * (`PhaseName.Action`) is left alone, since a view is never one of those. `cardCurrent.ref` is a reference, which is
 * compared with `===`, and is not flagged.
 */

const VIEW_NAME = /^[a-z]\w*(Current|Lki)\d*$/;
const EQUALITY = new Set(['===', '!==', '==', '!=']);
const MEMBERSHIP = new Set(['includes', 'indexOf', 'lastIndexOf', 'has']);
const TYPE_ONLY_WRAPPERS = new Set(['TSAsExpression', 'TSNonNullExpression', 'TSTypeAssertion', 'TSSatisfiesExpression']);

/** The expression under any casts, which do not change the value. */
function unwrap(node) {
    let inner = node;
    while (TYPE_ONLY_WRAPPERS.has(inner.type)) {
        inner = inner.expression;
    }
    return inner;
}

/** The view's name, if the expression is a name that holds a view. */
function viewName(node) {
    const inner = unwrap(node);
    return inner.type === 'Identifier' && VIEW_NAME.test(inner.name) ? inner.name : null;
}

const startsUpperCase = (name) => /^[A-Z]/.test(name);

function cannotBeAView(node) {
    const inner = unwrap(node);
    switch (inner.type) {
        case 'Literal':
        case 'TemplateLiteral':
            return true;
        case 'Identifier':
            return inner.name === 'undefined';
        case 'UnaryExpression':
            return inner.operator === 'void';
        case 'MemberExpression':
            return !inner.computed && inner.object.type === 'Identifier' && startsUpperCase(inner.object.name) &&
                inner.property.type === 'Identifier' && startsUpperCase(inner.property.name);
        default:
            return false;
    }
}

/** @type {import('eslint').Rule.RuleModule} */
export default {
    meta: {
        type: 'problem',
        docs: {
            description: 'Compare a view (`…Current`, `…Lki`) with `is()` or `isOneOf()`, not `===` or `includes` (D-38).'
        },
        messages: {
            equality: '`{{name}}` is a view, not the card, so `{{operator}}` compares it as an object and is never true against a card. Use `{{negation}}{{name}}.is(…)` (D-38).',
            membership: '`{{name}}` is a view, not the card, so `{{method}}` looks for that object and never finds it among cards. Use `{{name}}.isOneOf(…)` (D-38).'
        },
        schema: []
    },
    create(context) {
        return {
            BinaryExpression(node) {
                if (!EQUALITY.has(node.operator)) {
                    return;
                }
                for (const [operand, other] of [[node.left, node.right], [node.right, node.left]]) {
                    const name = viewName(operand);
                    if (name !== null && !cannotBeAView(other)) {
                        const negation = node.operator.startsWith('!') ? '!' : '';
                        context.report({ node: operand, messageId: 'equality', data: { name, operator: node.operator, negation } });
                        return;
                    }
                }
            },

            CallExpression(node) {
                const callee = node.callee;
                if (callee.type !== 'MemberExpression' || callee.computed || callee.property.type !== 'Identifier' ||
                    !MEMBERSHIP.has(callee.property.name) || node.arguments.length === 0) {
                    return;
                }
                const name = viewName(node.arguments[0]);
                if (name !== null) {
                    context.report({ node: node.arguments[0], messageId: 'membership', data: { name, method: callee.property.name } });
                }
            }
        };
    }
};

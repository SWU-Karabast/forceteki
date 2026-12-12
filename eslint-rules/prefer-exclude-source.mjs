/**
 * Leave out the ability's own card with the selector's `excludeSource: true`, not a comparison in `cardCondition`
 * (D-38).
 *
 * A card selector whose props take `excludeSource` checks it before `cardCondition`. Comparing the candidate with the
 * ability's own card in `cardCondition` says the same thing in a form that breaks once the candidate is a view, since
 * a view is never the card. Flags `card !== context.source` (in either order, or with `!=`), and the switch's
 * `!cardCurrent.is(context.source)`, where it is the whole of `cardCondition` or one of the conditions joined by `&&`
 * that make it, `context` being the callback's second parameter. A block body counts when its last statement is its
 * only `return`. The fix moves the comparison to `excludeSource: true`, and drops the context parameter if nothing
 * else uses it. The resolver checks `excludeSource` first, so for the ability's own card what ran before the
 * comparison no longer runs: the resolver's checks of a dependent cost or target, and the conditions written before
 * it. That can only remove a failure, or a side effect of those checks such as a random draw, never add one.
 *
 * Which props take `excludeSource` is told without types, by where the object is written: as `targetResolver`, as an
 * entry of `targetResolvers`, as the props of `selectCard`, or as the props of a cost that selects a card (the first
 * argument of `costs.defeat`, `costs.discardCardFromOwnHand` and `costs.returnToHandFromPlay`, the second of
 * `costs.dealDamage`). A props factory, `(context) => ({ … })`, stands where its object would. The codemod's switch
 * makes the same change with the type checker, but only where the comparison is the whole condition or comes first
 * (`excludeSource` and `takesExcludeSource` in `scripts/lki-codemod/switch.ts`). Keep the comparisons and props the
 * two recognize in step.
 *
 * LKI migration, temporary: on only in the sets the sweep has rewritten (`scripts/lki-codemod/sweptSets.json`); see
 * "Sweeping a set" in long-term-project-docs/lki-migration-guide.md.
 */

const NOT_EQUAL = new Set(['!==', '!=']);
const SELECT_COSTS = new Map([['defeat', 0], ['discardCardFromOwnHand', 0], ['returnToHandFromPlay', 0], ['dealDamage', 1]]);
const TYPE_ONLY_WRAPPERS = new Set(['TSAsExpression', 'TSNonNullExpression', 'TSTypeAssertion', 'TSSatisfiesExpression']);
const FUNCTIONS = new Set(['ArrowFunctionExpression', 'FunctionExpression', 'FunctionDeclaration']);

/** The expression under any casts, which do not change the value. */
function unwrap(node) {
    let inner = node;
    while (TYPE_ONLY_WRAPPERS.has(inner.type)) {
        inner = inner.expression;
    }
    return inner;
}

function keyName(property) {
    if (property.computed) {
        return null;
    }
    if (property.key.type === 'Identifier') {
        return property.key.name;
    }
    return property.key.type === 'Literal' ? String(property.key.value) : null;
}

function isNamed(node, name) {
    const inner = unwrap(node);
    return inner.type === 'Identifier' && inner.name === name;
}

/** Whether the props object `object` is one whose selector takes `excludeSource` (above). */
function takesExcludeSource(object) {
    let props = object;
    if (props.parent.type === 'ArrowFunctionExpression' && props.parent.body === props) {
        props = props.parent;
    }
    const holder = props.parent;
    if (holder.type === 'Property' && holder.value === props) {
        if (keyName(holder) === 'targetResolver') {
            return true;
        }
        const resolvers = holder.parent;
        const resolversHolder = resolvers.parent;
        return resolversHolder.type === 'Property' && resolversHolder.value === resolvers && keyName(resolversHolder) === 'targetResolvers';
    }
    if (holder.type !== 'CallExpression' || holder.callee.type !== 'MemberExpression' || holder.callee.computed ||
      holder.callee.property.type !== 'Identifier') {
        return false;
    }
    const index = holder.arguments.indexOf(props);
    const method = holder.callee.property.name;
    if (method === 'selectCard') {
        return index === 0;
    }
    const owner = holder.callee.object;
    const isCost = owner.type === 'MemberExpression' && !owner.computed && owner.property.type === 'Identifier' && owner.property.name === 'costs';
    return isCost && SELECT_COSTS.get(method) === index;
}

/** Whether `node` says the candidate is not the ability's own card. */
function leavesOutSource(node, candidate, context) {
    const isSource = (expression) => {
        const inner = unwrap(expression);
        return inner.type === 'MemberExpression' && !inner.computed && inner.property.type === 'Identifier' &&
            inner.property.name === 'source' && isNamed(inner.object, context);
    };
    const inner = unwrap(node);
    if (inner.type === 'BinaryExpression' && NOT_EQUAL.has(inner.operator)) {
        return (isNamed(inner.left, candidate) && isSource(inner.right)) || (isNamed(inner.right, candidate) && isSource(inner.left));
    }
    if (inner.type === 'UnaryExpression' && inner.operator === '!') {
        const call = unwrap(inner.argument);
        return call.type === 'CallExpression' && call.arguments.length === 1 && call.callee.type === 'MemberExpression' &&
            !call.callee.computed && call.callee.property.type === 'Identifier' && call.callee.property.name === 'is' &&
            isNamed(call.callee.object, candidate) && isSource(call.arguments[0]);
    }
    return false;
}

function conjuncts(node) {
    return node.type === 'LogicalExpression' && node.operator === '&&' ? [...conjuncts(node.left), node.right] : [node];
}

/** The `return` statements of `fn` itself, not of the functions inside it. */
function returnsOf(fn, visitorKeys) {
    const found = [];
    const visit = (node) => {
        if (node.type === 'ReturnStatement') {
            found.push(node);
        }
        for (const key of visitorKeys[node.type] ?? []) {
            for (const child of [node[key]].flat()) {
                if (child && typeof child.type === 'string' && !FUNCTIONS.has(child.type)) {
                    visit(child);
                }
            }
        }
    };
    visit(fn.body);
    return found;
}

/** What the callback answers for every card that reaches its end, and whether that is all it does. */
function answerOf(callback, visitorKeys) {
    if (callback.body.type !== 'BlockStatement') {
        return { answer: callback.body, alone: true };
    }
    const statements = callback.body.body;
    const last = statements[statements.length - 1];
    const returns = returnsOf(callback, visitorKeys);
    if (!last || last.type !== 'ReturnStatement' || !last.argument || returns.length !== 1) {
        return null;
    }
    return { answer: last.argument, alone: statements.length === 1 };
}

/** @type {import('eslint').Rule.RuleModule} */
export default {
    meta: {
        type: 'suggestion',
        fixable: 'code',
        docs: {
            description: 'Leave out the ability\'s own card with the selector\'s `excludeSource: true`, not a comparison in `cardCondition` (D-38).'
        },
        messages: {
            excludeSource: 'Say `excludeSource: true` on the selector instead of comparing the candidate with `{{context}}.source` in `cardCondition` (D-38).'
        },
        schema: []
    },
    create(context) {
        const sourceCode = context.sourceCode;

        /** The tokens of `node` with the parentheses around it, if any. */
        const withParens = (node) => {
            let first = sourceCode.getFirstToken(node);
            let last = sourceCode.getLastToken(node);
            for (;;) {
                const before = sourceCode.getTokenBefore(first);
                const after = sourceCode.getTokenAfter(last);
                if (!before || !after || before.value !== '(' || after.value !== ')') {
                    return { first, last };
                }
                first = before;
                last = after;
            }
        };

        return {
            Property(property) {
                const callback = property.value;
                if (keyName(property) !== 'cardCondition' || (callback.type !== 'ArrowFunctionExpression' && callback.type !== 'FunctionExpression') ||
                  callback.params.length < 2 || callback.params[0].type !== 'Identifier' || callback.params[1].type !== 'Identifier') {
                    return;
                }
                const object = property.parent;
                if (object.type !== 'ObjectExpression' || !takesExcludeSource(object) ||
                  object.properties.some((other) => other.type === 'Property' && keyName(other) === 'excludeSource')) {
                    return;
                }
                const found = answerOf(callback, sourceCode.visitorKeys);
                if (!found) {
                    return;
                }
                const candidate = callback.params[0].name;
                const contextName = callback.params[1].name;
                const operands = conjuncts(found.answer);
                const index = operands.findIndex((operand) => leavesOutSource(operand, candidate, contextName));
                if (index < 0) {
                    return;
                }
                const comparison = operands[index];
                const excludeSource = 'excludeSource: true';

                const fix = (fixer) => {
                    if (operands.length === 1) {
                        // The comparison is all the callback says, so the property goes; but not statements before it.
                        return found.alone ? fixer.replaceText(property, excludeSource) : null;
                    }
                    const { first, last } = withParens(comparison);
                    let removed;
                    if (index === 0) {
                        const and = sourceCode.getTokenAfter(last);
                        removed = [first.range[0], sourceCode.getTokenAfter(and).range[0]];
                    } else {
                        const and = sourceCode.getTokenBefore(first);
                        removed = [sourceCode.getTokenBefore(and).range[1], last.range[1]];
                    }

                    const lineStart = sourceCode.text.lastIndexOf('\n', property.range[0] - 1) + 1;
                    const indent = sourceCode.text.slice(lineStart, property.range[0]);
                    const fixes = [
                        fixer.insertTextBefore(property, (/^[ \t]*$/).test(indent) ? `${excludeSource},\n${indent}` : `${excludeSource}, `),
                        fixer.removeRange(removed)
                    ];

                    const variable = sourceCode.getDeclaredVariables(callback).find((declared) => declared.name === contextName);
                    const stillUsed = variable?.references.some((reference) =>
                        reference.identifier.range[0] < removed[0] || reference.identifier.range[1] > removed[1]);
                    if (variable && !stillUsed && callback.params.length === 2) {
                        fixes.push(fixer.removeRange([callback.params[0].range[1], callback.params[1].range[1]]));
                    }
                    return fixes;
                };

                context.report({ node: comparison, messageId: 'excludeSource', data: { context: contextName }, fix });
            }
        };
    }
};

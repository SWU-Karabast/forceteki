// Renders the official API's rich text (Lexical JSON) as the plain text the engine reads.
//
// The engine parses keywords out of card text (KeywordHelpers: "Piloting [2 resources Cunning Heroism]",
// "Smuggle [3 resources, Cunning]", "Raid 2", ...) and checks it for "When Played" and similar ability
// labels, so the text keeps the format of the old card API:
//   - one paragraph or list item per line;
//   - an icon is a word: a cost is "N resource(s)", the exhaust icon is "Exhaust" and an aspect is its name,
//     separated from its neighbours by spaces ("Piloting [2 resources Cunning Heroism]", "pay 1 resource",
//     "a Villainy unit").

import type { ILexicalNode, IRichText } from './officialApi';

/** Containers whose content is one line of text. */
const lineNodeTypes = new Set(['paragraph', 'listitem', 'heading', 'quote']);

const costIconPattern = /^cost_(\d+)$/;

function iconWord(icon: string | undefined): string {
    if (icon == null) {
        throw new Error('Rich text has an icon node without an icon name');
    }

    const costMatch = costIconPattern.exec(icon);
    if (costMatch) {
        const amount = Number(costMatch[1]);
        return `${amount} resource${amount === 1 ? '' : 's'}`;
    }

    // exhaust and the aspects (vigilance, command, aggression, cunning, heroism, villainy)
    return icon.charAt(0).toUpperCase() + icon.slice(1);
}

/** Renders the inline content of one line: text, icons and line breaks. */
function renderInline(nodes: ILexicalNode[]): string {
    let line = '';

    for (const node of nodes) {
        switch (node.type) {
            case 'text':
                line += node.text ?? '';
                break;
            case 'linebreak':
                line += '\n';
                break;
            case 'icon': {
                // An icon touching a word or another icon gets a space, except straight after an opening bracket or a
                // hyphen, plain or non-breaking ("non-Villainy").
                if (line.length > 0 && !(/[\s[(\-\u2011]$/).test(line)) {
                    line += ' ';
                }
                line += iconWord(node.icon);
                break;
            }
            default:
                line += renderInline(node.children ?? []);
        }
    }

    return line;
}

/** Adds a space between an icon word and the word or parenthesis that follows it when the source had none ("a{villainy}card"). */
function spaceAfterIcons(nodes: ILexicalNode[]): ILexicalNode[] {
    return nodes.map((node, index) => {
        const previous = nodes[index - 1];
        if (node.type === 'text' && previous?.type === 'icon' && (/^[\p{L}\p{N}(]/u).test(node.text ?? '')) {
            return { ...node, text: ' ' + node.text };
        }
        return node;
    });
}

function collectLines(node: ILexicalNode, lines: string[]) {
    if (lineNodeTypes.has(node.type)) {
        lines.push(renderInline(spaceAfterIcons(node.children ?? [])));
        return;
    }

    for (const child of node.children ?? []) {
        collectLines(child, lines);
    }
}

/** Normalizes typographic apostrophes to the ASCII one, as most of the old card text had them. */
function normalizeQuotes(text: string) {
    return text.replace(/[‘’]/g, '\'');
}

/**
 * Renders a rich-text field as plain text, one line per paragraph or list item. Blank lines are dropped.
 * Returns null when the field is absent or empty.
 */
export function renderAbilityText(richText: IRichText | null | undefined): string | null {
    if (richText?.root == null) {
        return null;
    }

    const lines: string[] = [];
    collectLines(richText.root, lines);

    const text = lines
        .flatMap((line) => line.split('\n'))
        .map((line) => normalizeQuotes(line).trim())
        .filter((line) => line.length > 0)
        .join('\n');

    return text.length > 0 ? text : null;
}

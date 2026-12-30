// Renders the official API's rich text as the plain text the engine reads.
//
// The API serves each text box as HTML rendered from its Lexical editor (`abilityText_html` and friends):
//   <div class="payload-richtext"><p><strong>Action [</strong><i class="lexical-icon icon-exhaust"
//   data-icon="exhaust">exhaust</i><strong>]:</strong> Attack with a unit.</p></div>
// The markup is small and regular (div, p, ul/li, strong, em, br and icon <i>s), so it is parsed here into a
// tree of nodes rather than with an HTML library, and any tag or entity outside that set stops the run.
//
// The engine parses keywords out of card text (KeywordHelpers: "Piloting [2 resources Cunning Heroism]",
// "Smuggle [3 resources, Cunning]", "Raid 2", ...) and checks it for "When Played" and similar ability
// labels, so the text keeps the format of the old card API:
//   - one paragraph or list item per line;
//   - an icon is a word: a cost is "N resource(s)", the exhaust icon is "Exhaust" and an aspect is its name,
//     separated from its neighbours by spaces ("Piloting [2 resources Cunning Heroism]", "pay 1 resource",
//     "a Villainy unit").

enum NodeType {
    Root = 'root',
    Line = 'line',
    Inline = 'inline',
    Text = 'text',
    LineBreak = 'linebreak',
    Icon = 'icon',
}

interface ITextNode {
    type: NodeType.Text;
    text: string;
}

interface ILineBreakNode {
    type: NodeType.LineBreak;
}

interface IIconNode {
    type: NodeType.Icon;
    icon: string;
}

interface IContainerNode {
    type: NodeType.Root | NodeType.Line | NodeType.Inline;
    children: IRichTextNode[];
}

type ILeafNode = ITextNode | ILineBreakNode | IIconNode;
type IRichTextNode = ILeafNode | IContainerNode;

// ############################# Parsing the HTML #############################

/** Tags whose content is one line of text. */
const lineTags = new Set(['p', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote']);

/** Tags that only group or format their content. */
const containerTags = new Set(['div', 'ul', 'ol', 'strong', 'b', 'em', 'u', 's', 'span']);

const namedEntities: Record<string, string> = {
    amp: '&',
    lt: '<',
    gt: '>',
    quot: '"',
    apos: '\'',
    nbsp: ' ',
};

function decodeEntities(text: string): string {
    return text.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (entity, name: string) => {
        if (name.startsWith('#x') || name.startsWith('#X')) {
            return String.fromCodePoint(parseInt(name.slice(2), 16));
        }
        if (name.startsWith('#')) {
            return String.fromCodePoint(parseInt(name.slice(1), 10));
        }
        const decoded = namedEntities[name.toLowerCase()];
        if (decoded == null) {
            throw new Error(`Rich text has an HTML entity the text renderer does not know: ${entity}`);
        }
        return decoded;
    });
}

const tagPattern = /<(\/?)([a-z][a-z\d]*)((?:\s+[\w-]+(?:="[^"]*")?)*)\s*(\/?)>/gi;
const iconAttributePattern = /\bdata-icon="([^"]*)"/;

/** Parses the API's rich-text HTML into a node tree. Throws on markup it does not expect. */
function parseHtml(html: string): IContainerNode {
    const root: IContainerNode = { type: NodeType.Root, children: [] };
    const stack: { tag: string; node: IContainerNode }[] = [{ tag: '', node: root }];
    const current = () => stack[stack.length - 1];

    // the text inside an icon <i> is the icon's name, which the icon node already carries
    let insideIcon = false;
    let position = 0;

    const addText = (raw: string) => {
        if (raw.length > 0 && !insideIcon) {
            current().node.children.push({ type: NodeType.Text, text: decodeEntities(raw) });
        }
    };

    for (const match of html.matchAll(tagPattern)) {
        addText(html.slice(position, match.index));
        position = match.index + match[0].length;

        const [, closing, rawTag, attributes, selfClosing] = match;
        const tag = rawTag.toLowerCase();

        if (tag === 'br') {
            current().node.children.push({ type: NodeType.LineBreak });
            continue;
        }

        if (insideIcon) {
            if (!closing || tag !== 'i') {
                throw new Error(`Rich text has a <${closing}${tag}> inside an icon: ${html}`);
            }
            insideIcon = false;
            continue;
        }

        if (closing) {
            if (current().tag !== tag) {
                throw new Error(`Rich text closes <${tag}> while <${current().tag || 'nothing'}> is open: ${html}`);
            }
            stack.pop();
            continue;
        }

        if (tag === 'i') {
            const icon = iconAttributePattern.exec(attributes)?.[1];
            if (!icon) {
                throw new Error(`Rich text has an <i> without an icon name: ${html}`);
            }
            current().node.children.push({ type: NodeType.Icon, icon });
            insideIcon = !selfClosing;
            continue;
        }

        let node: IContainerNode;
        if (lineTags.has(tag)) {
            node = { type: NodeType.Line, children: [] };
        } else if (containerTags.has(tag)) {
            node = { type: NodeType.Inline, children: [] };
        } else {
            throw new Error(`Rich text has a <${tag}> tag, which the text renderer does not know: ${html}`);
        }

        current().node.children.push(node);
        if (!selfClosing) {
            stack.push({ tag, node });
        }
    }

    addText(html.slice(position));

    if (insideIcon || stack.length > 1) {
        throw new Error(`Rich text leaves <${insideIcon ? 'i' : current().tag}> open: ${html}`);
    }

    return root;
}

// ############################# Rendering the text #############################

const costIconPattern = /^cost_(\d+)$/;

function iconWord(icon: string): string {
    const costMatch = costIconPattern.exec(icon);
    if (costMatch) {
        const amount = Number(costMatch[1]);
        return `${amount} resource${amount === 1 ? '' : 's'}`;
    }

    // exhaust and the aspects (vigilance, command, aggression, cunning, heroism, villainy)
    return icon.charAt(0).toUpperCase() + icon.slice(1);
}

/**
 * The text, icons and line breaks of a line, in order. The formatting tags around them (bold, italic) are dropped,
 * which leaves the flat run of nodes the old Lexical JSON had, where formatting was a flag on each text node.
 */
function flattenLine(nodes: IRichTextNode[], leaves: ILeafNode[] = []): ILeafNode[] {
    for (const node of nodes) {
        if ('children' in node) {
            flattenLine(node.children, leaves);
        } else {
            leaves.push(node);
        }
    }
    return leaves;
}

/** Renders one line from its flattened nodes. */
function renderLine(nodes: ILeafNode[]): string {
    let line = '';

    for (const [index, node] of nodes.entries()) {
        switch (node.type) {
            case NodeType.Text: {
                // An icon followed straight by a word or parenthesis gets a space when the source had none ("a{villainy}card").
                const followsIcon = nodes[index - 1]?.type === NodeType.Icon;
                line += (followsIcon && (/^[\p{L}\p{N}(]/u).test(node.text) ? ' ' : '') + node.text;
                break;
            }
            case NodeType.LineBreak:
                line += '\n';
                break;
            case NodeType.Icon:
                // An icon touching a word or another icon gets a space, except straight after an opening bracket or a
                // hyphen, plain or non-breaking ("non-Villainy").
                if (line.length > 0 && !(/[\s[(\-\u2011]$/).test(line)) {
                    line += ' ';
                }
                line += iconWord(node.icon);
                break;
        }
    }

    return line;
}

function collectLines(node: IRichTextNode, lines: string[]) {
    if (node.type === NodeType.Line) {
        lines.push(renderLine(flattenLine(node.children)));
        return;
    }

    if (node.type === NodeType.Text) {
        // text between lines (whitespace between a list's items, say)
        if (node.text.trim() !== '') {
            throw new Error(`Rich text has text outside a paragraph: "${node.text}"`);
        }
        return;
    }

    for (const child of 'children' in node ? node.children : []) {
        collectLines(child, lines);
    }
}

/** Normalizes typographic apostrophes to the ASCII one, as most of the old card text had them. */
function normalizeQuotes(text: string) {
    return text.replace(/[‘’]/g, '\'');
}

/**
 * Renders a rich-text HTML field as plain text, one line per paragraph or list item. Blank lines are dropped.
 * Returns null when the field is absent or empty.
 */
export function renderAbilityText(html: string | null | undefined): string | null {
    if (html == null || html.trim() === '') {
        return null;
    }

    const lines: string[] = [];
    collectLines(parseHtml(html), lines);

    const text = lines
        .flatMap((line) => line.split('\n'))
        .map((line) => normalizeQuotes(line).trim())
        .filter((line) => line.length > 0)
        .join('\n');

    return text.length > 0 ? text : null;
}

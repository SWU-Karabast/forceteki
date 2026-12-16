// Renders the official API's card text (HTML made from its rich text) as the plain text the engine reads.
//
// The engine parses keywords out of card text (KeywordHelpers: "Piloting [2 resources Cunning Heroism]",
// "Smuggle [3 resources, Cunning]", "Raid 2", ...) and checks it for "When Played" and similar ability
// labels, so the text keeps the format of the old card API:
//   - one paragraph or list item per line;
//   - an icon is a word: a cost is "N resource(s)", the exhaust icon is "Exhaust" and an aspect is its name,
//     separated from its neighbours by spaces ("Piloting [2 resources Cunning Heroism]", "pay 1 resource",
//     "a Villainy unit").

/** Tags that start and end a line of text. */
const lineTags = new Set(['p', 'li', 'br', 'ul', 'div']);

/** Tags that only style the text inside them. */
const styleTags = new Set(['strong', 'em']);

/** An icon with the name the API repeats inside it, another tag, or the text up to the next tag. */
const tokenPattern = /<i\b[^>]*\bdata-icon="([^"]+)"[^>]*>[^<]*<\/i>|<\/?([a-z0-9]+)[^>]*>|([^<]+)/g;

const costIconPattern = /^cost_(\d+)$/;

const htmlEntities = new Map([['&#39;', '\''], ['&quot;', '"'], ['&lt;', '<'], ['&gt;', '>'], ['&amp;', '&']]);

function iconWord(icon: string): string {
    const costMatch = costIconPattern.exec(icon);
    if (costMatch) {
        const amount = Number(costMatch[1]);
        return `${amount} resource${amount === 1 ? '' : 's'}`;
    }

    // exhaust and the aspects (vigilance, command, aggression, cunning, heroism, villainy)
    return icon.charAt(0).toUpperCase() + icon.slice(1);
}

function decodeEntities(text: string): string {
    return text.replace(/&[^;\s]+;/g, (entity) => {
        const character = htmlEntities.get(entity);
        if (character == null) {
            throw new Error(`Card text has an HTML entity that abilityText.ts does not know: ${entity}`);
        }
        return character;
    });
}

/** Normalizes typographic apostrophes to the ASCII one, as most of the old card text had them. */
function normalizeQuotes(text: string) {
    return text.replace(/[‘’]/g, '\'');
}

/**
 * Renders a card text field as plain text, one line per paragraph or list item. Blank lines are dropped. Returns null
 * when the field is empty. Throws when it is missing or has markup this does not know, which means that the API has
 * changed: the card would otherwise be written without its text.
 */
export function renderAbilityText(html: string | null | undefined): string | null {
    if (html == null) {
        throw new Error('A card record has no text field, not even an empty one: the official API has changed how it sends card text');
    }

    let text = '';
    let followsIcon = false;

    for (const [token, icon, tag, rawText] of html.matchAll(tokenPattern)) {
        if (icon != null) {
            // An icon touching a word or another icon gets a space, except at the start of a line or straight after an
            // opening bracket or a hyphen, plain or non-breaking ("non-Villainy").
            if (text.length > 0 && !(/[\s[(\-\u2011]$/).test(text)) {
                text += ' ';
            }
            text += iconWord(icon);
            followsIcon = true;
        } else if (rawText != null) {
            const decoded = decodeEntities(rawText);
            // so does the word or parenthesis after it ("a{villainy}card")
            text += (followsIcon && (/^[\p{L}\p{N}(]/u).test(decoded) ? ' ' : '') + decoded;
            followsIcon = false;
        } else if (lineTags.has(tag)) {
            text += '\n';
            followsIcon = false;
        } else if (!styleTags.has(tag)) {
            throw new Error(`Card text has a tag that abilityText.ts does not know: ${token}`);
        }
    }

    const lines = text
        .split('\n')
        .map((line) => normalizeQuotes(line).trim())
        .filter((line) => line.length > 0);

    return lines.length > 0 ? lines.join('\n') : null;
}

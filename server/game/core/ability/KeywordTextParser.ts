// Reads which of a card's keywords its text turns on, and their values ("Raid 2", "Smuggle [3 resources, Cunning]").
// It imports nothing from the engine but its constants, so the card data scripts (scripts/cardData) read a card's
// keywords exactly as the engine does: KeywordHelpers.parseKeywords builds the engine's keyword instances from this.

import { KeywordName } from '../Constants';

/** The keywords with a number ("Raid 2"). */
export const isNumericType: Record<KeywordName, boolean> = {
    [KeywordName.Ambush]: false,
    [KeywordName.Bolster]: true,
    [KeywordName.Bounty]: false,
    [KeywordName.Coordinate]: false,
    [KeywordName.Exploit]: true,
    [KeywordName.Fortify]: false,
    [KeywordName.Grit]: false,
    [KeywordName.Hidden]: false,
    [KeywordName.Overwhelm]: false,
    [KeywordName.Piloting]: false,
    [KeywordName.Plot]: false,
    [KeywordName.Raid]: true,
    [KeywordName.Restore]: true,
    [KeywordName.Saboteur]: false,
    [KeywordName.Sentinel]: false,
    [KeywordName.Shielded]: false,
    [KeywordName.Smuggle]: false,
    [KeywordName.Support]: false
};

/** The keywords with a cost ("Smuggle [3 resources, Cunning]"). */
const hasCost: ReadonlySet<KeywordName> = new Set([KeywordName.Smuggle, KeywordName.Piloting]);

/** The cost a keyword's text gives it. */
export interface IParsedKeywordCost {
    amount: number;

    /** As the text names them, in lower case. */
    aspects: string[];

    /** Whether the cost names more than resources and aspects. */
    additionalCosts: boolean;
}

/** A keyword a card's text turns on, with the value the text gives it. */
export interface IParsedKeyword {
    name: KeywordName;

    /** A numeric keyword's number. */
    value?: number;

    /** Smuggle's or Piloting's cost. */
    cost?: IParsedKeywordCost;
}

function getRegexForKeyword(keyword: KeywordName) {
    // these regexes check that the keyword is starting on its own line, indicating that it's not part of an ability text.
    // For numeric keywords, the regex also grabs the numeric value after the keyword as a capture group.
    // For Smuggle, this also captures the aspects that are part of the Smuggle cost.
    // Does not capture any ability text for Bounty or Coordinate since that must provided explicitly in the card implementation.

    switch (keyword) {
        case KeywordName.Ambush:
            return /(?:^|(?:\n))Ambush/g;
        case KeywordName.Bolster:
            return /(?:^|(?:\n))Bolster ([\d]+)/g;
        case KeywordName.Bounty:
            return /(?:^|(?:\n))Bounty/g;
        case KeywordName.Coordinate:
            return /(?:^|(?:\n))Coordinate/g;
        case KeywordName.Exploit:
            return /(?:^|(?:\n))Exploit ([\d]+)/g;
        case KeywordName.Fortify:
            return /(?:^|(?:\n))Fortify/g;
        case KeywordName.Grit:
            return /(?:^|(?:\n))Grit/g;
        case KeywordName.Hidden:
            return /(?:^|(?:\n))Hidden/g;
        case KeywordName.Overwhelm:
            return /(?:^|(?:\n))Overwhelm/g;
        case KeywordName.Piloting:
            return /Piloting\s\[\s*(\d+)\s+resource(?:s)?\s*([\w\s]*)\]/g;
        case KeywordName.Plot:
            return /(?:^|(?:\n))Plot/g;
        case KeywordName.Raid:
            return /(?:^|(?:\n))Raid ([\d]+)/g;
        case KeywordName.Restore:
            return /(?:^|(?:\n))Restore ([\d]+)/g;
        case KeywordName.Saboteur:
            return /(?:^|(?:\n))Saboteur/g;
        case KeywordName.Sentinel:
            return /(?:^|(?:\n))Sentinel/g;
        case KeywordName.Shielded:
            return /(?:^|(?:\n))Shielded/g;
        case KeywordName.Smuggle:
            return /(?:\n)?Smuggle\s\[\s*(\d+)\s+resources(?:,\s*|\s+)([\w\s]+)(,.*)?\]/g;
        case KeywordName.Support:
            return /(?:^|(?:\n))Support/g;
        default:
            // eslint-disable-next-line forceteki/no-raw-token-text
            throw new Error(`Keyword '${keyword}' is not implemented yet`);
    }
}

/**
 * The text's match for a keyword that it turns on, or null if it does not. Throws if the text turns the keyword on
 * more than once.
 */
function findKeywordMatch(keyword: KeywordName, text: string, cardName: string): RegExpMatchArray | null {
    const matchIter = text.matchAll(getRegexForKeyword(keyword));

    const match = matchIter.next();
    if (match.done) {
        return null;
    }

    if (matchIter.next().done !== true) {
        throw new Error(`Expected to match at most one instance of enabled keyword ${keyword} in card ${cardName}, but found multiple`);
    }

    return match.value;
}

function parseCost(match: RegExpMatchArray): IParsedKeywordCost {
    const aspectString = match[2];

    return {
        amount: Number(match[1]),
        aspects: aspectString && aspectString.length > 0 ? aspectString.toLowerCase().split(' ') : [],
        additionalCosts: match[3] !== undefined,
    };
}

/**
 * The keywords of `expectedKeywords` that the card's text turns on, in that order, with their values. A keyword is on
 * when a line of the text starts with it, so one named only inside an ability ("gains Raid 2") is not. Piloting is read
 * from the card's Piloting text, every other keyword from its text.
 *
 * @param cardName For error messages: the text must turn each keyword on at most once.
 */
export function parseKeywordsFromText(expectedKeywords: KeywordName[], cardText: string, pilotText: string, cardName: string): IParsedKeyword[] {
    const keywords: IParsedKeyword[] = [];

    for (const name of expectedKeywords) {
        const match = findKeywordMatch(name, name === KeywordName.Piloting ? pilotText : cardText, cardName);
        if (match == null) {
            continue;
        }

        if (isNumericType[name]) {
            // regex capture group will be numeric keyword value
            keywords.push({ name, value: Number(match[1]) });
        } else if (hasCost.has(name)) {
            keywords.push({ name, cost: parseCost(match) });
        } else {
            keywords.push({ name });
        }
    }

    return keywords;
}

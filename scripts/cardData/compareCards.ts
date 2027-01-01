// How a mock differs from the official card that replaces it: `fetch-cards` asks about each difference before it
// replaces the mock, and `check-mock-changes` checks that the PR description lists the ones accepted. Only values that
// affect how the card plays are differences. Other text that differs is only reported, since a mock's text is the
// preview's, worded and punctuated as it was then.

import type { IMockCard } from '../../card-data/defineCard';
import type { KeywordName } from '../../server/game/core/Constants';
import type { IParsedKeyword } from '../../server/game/core/ability/KeywordTextParser';
import { parseKeywordsFromText } from '../../server/game/core/ability/KeywordTextParser';
import type { CardDataFile } from './cardDataFile';
import { buildInternalName, formatSetCode } from './cardRecord';

/** The values that affect how a card plays, in the order they are compared and shown. */
export enum PlayField {

    /** The internal name, so a change of capitalization or punctuation in the title or subtitle is not one. */
    Name = 'name',
    Type = 'type',
    Arena = 'arena',
    Unique = 'unique',
    Cost = 'cost',
    Power = 'power',
    Hp = 'hp',
    UpgradePower = 'upgradePower',
    UpgradeHp = 'upgradeHp',
    Aspects = 'aspects',
    Traits = 'traits',

    /** The keywords the text turns on, with their values, read as the engine reads them. */
    Keywords = 'keywords',

    /** A leader whose deployed side is a different character: that side's name, aspects and traits. */
    BackSideName = 'backSideName',
    BackSideAspects = 'backSideAspects',
    BackSideTraits = 'backSideTraits',
}

/** A value that affects play and differs, as the mock and the official card have it, formatted for people. */
export interface IPlayDifference {
    field: PlayField;
    mock: string;
    official: string;
}

const none = 'none';

function formatNumber(value: number | null | undefined): string {
    return value == null ? none : String(value);
}

/** In alphabetical order, keeping repeats: a doubled aspect is two. */
function formatList(values: readonly string[] | null | undefined): string {
    return values == null || values.length === 0 ? none : [...values].sort().join(', ');
}

function describeKeyword(keyword: IParsedKeyword): string {
    if (keyword.value != null) {
        return `${keyword.name} ${keyword.value}`;
    }
    if (keyword.cost != null) {
        const parts = [`${keyword.cost.amount} resources`];
        if (keyword.cost.aspects.length > 0) {
            parts.push(keyword.cost.aspects.join(' '));
        }
        if (keyword.cost.additionalCosts) {
            parts.push('another cost');
        }
        return `${keyword.name} [${parts.join(', ')}]`;
    }
    return keyword.name;
}

/**
 * The keywords the card's text turns on, with their values, read the way the engine reads them (Card.ts): a leader's
 * from its deployed side's text, then from its own.
 */
export function keywordsOf(card: CardDataFile): IParsedKeyword[] {
    const keywords = (card.keywords ?? []) as KeywordName[];
    const pilotText = card.pilotText ?? '';
    const parse = (text: string | null | undefined) => parseKeywordsFromText(keywords, text ?? '', pilotText, card.internalName);

    return card.types.includes('leader') ? [...parse(card.deployBox), ...parse(card.text)] : parse(card.text);
}

const playValues: Record<PlayField, (card: CardDataFile) => string> = {
    [PlayField.Name]: (card) => card.internalName,
    [PlayField.Type]: (card) => formatList(card.types),
    [PlayField.Arena]: (card) => card.arena ?? none,
    [PlayField.Unique]: (card) => (card.unique ? 'yes' : 'no'),
    [PlayField.Cost]: (card) => formatNumber(card.cost),
    [PlayField.Power]: (card) => formatNumber(card.power),
    [PlayField.Hp]: (card) => formatNumber(card.hp),
    [PlayField.UpgradePower]: (card) => formatNumber(card.upgradePower),
    [PlayField.UpgradeHp]: (card) => formatNumber(card.upgradeHp),
    [PlayField.Aspects]: (card) => formatList(card.aspects),
    [PlayField.Traits]: (card) => formatList(card.traits),
    [PlayField.Keywords]: (card) => formatList(keywordsOf(card).map(describeKeyword)),
    [PlayField.BackSideName]: (card) => (card.backSideTitle == null ? none : buildInternalName(card.backSideTitle, card.backSideSubtitle)),
    [PlayField.BackSideAspects]: (card) => formatList(card.backSideAspects),
    [PlayField.BackSideTraits]: (card) => formatList(card.backSideTraits),
};

/**
 * An upgrade's power and HP are its upgrade stats: generation gives an official upgrade the stats in upgradeStats.ts
 * as both, and a mock of an upgrade need not give them. So between two upgrades they are compared as upgrade stats.
 */
const upgradeModifierFields: ReadonlySet<PlayField> = new Set([PlayField.Power, PlayField.Hp]);

/** The values that affect play and differ between a mock's card data and its official card's. */
export function findPlayDifferences(mock: CardDataFile, official: CardDataFile): IPlayDifference[] {
    const bothUpgrades = mock.types.includes('upgrade') && official.types.includes('upgrade');
    return Object.values(PlayField)
        .filter((field) => !(bothUpgrades && upgradeModifierFields.has(field)))
        .map((field) => ({ field, mock: playValues[field](mock), official: playValues[field](official) }))
        .filter((difference) => difference.mock !== difference.official);
}

/** The text fields a mock may give, compared for the report only. */
const textFields = ['text', 'deployBox', 'epicAction'] as const;

/** Text without reminder text (in parentheses), punctuation, capitalization or spacing. */
function normalizeText(text: string): string {
    return text
        .replace(/\([^)]*\)/g, ' ')
        .toLowerCase()
        .replace(/[^\w\s]|_/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

/**
 * The text fields the mock gives whose wording differs from the official card's in more than reminder text,
 * punctuation and capitalization. For the report: a person reads them, but they are not resolved like a difference.
 */
export function findTextChanges(mock: IMockCard, official: CardDataFile): string[] {
    return textFields.filter((field) => {
        const mockText = mock[field];
        return mockText != null && normalizeText(mockText) !== normalizeText(official[field] ?? '');
    });
}

/**
 * The card among `cards` that a mock's card data is: the one with its internal name, or else the one with its
 * printing (when the official card's name differs from the mock's). Null if there is none.
 */
export function findCardOfMock(mock: CardDataFile, cards: CardDataFile[]): { card: CardDataFile; byName: boolean } | null {
    const byName = cards.find((card) => card.internalName === mock.internalName);
    if (byName != null) {
        return { card: byName, byName: true };
    }

    const printing = formatSetCode(mock.setId);
    const byPrinting = cards.find((card) => (card.setCodes ?? []).some((setCode) => formatSetCode(setCode) === printing));
    return byPrinting == null ? null : { card: byPrinting, byName: false };
}

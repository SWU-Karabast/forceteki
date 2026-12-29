// Checks the shape of a record loaded from card-data/ (official, mocks), so a mistake there is reported with the file it
// is in rather than turning into wrong card data. Type checking (`npx tsc -p card-data`) covers the same ground, but
// generation runs without it.

import { cardTypeNames, translatedLanguages } from '../../card-data/defineCard';
import { Aspect, KeywordName, Trait } from '../../server/game/core/Constants';
import { SwuSetId } from '../../server/utils/deck/SwuSetData';

export interface IFieldRule {
    required?: boolean;
    check: (value: unknown) => boolean;

    /** What the value should be, for the error message. */
    expected: string;
}

export type FieldRules = Record<string, IFieldRule>;

const aspects = new Set<string>(Object.values(Aspect));
const traits = new Set<string>(Object.values(Trait));
const keywords = new Set<string>(Object.values(KeywordName));
const setCodes = new Set<string>(Object.values(SwuSetId).map((setId) => setId.toUpperCase()));
const cardTypes = new Set<string>(cardTypeNames);

export const isText = (value: unknown) => typeof value === 'string' && value.length > 0;
export const isWholeNumber = (value: unknown) => typeof value === 'number' && Number.isInteger(value);
export const isCount = (value: unknown) => isWholeNumber(value) && (value as number) >= 0;
export const isListOf = (names: Set<string>) => (value: unknown) => Array.isArray(value) && value.every((name) => names.has(name));
export const isMockKeywordList = (value: unknown) => Array.isArray(value) &&
  value.every((keyword) => typeof keyword === 'string' && (/^[a-z]+( \d+)?$/).test(keyword) && keywords.has(keyword.split(' ')[0]));
export const isTraitName = (value: unknown) => traits.has(value as string);
export const isCardType = (value: unknown) => cardTypes.has(value as string);
export const isArena = (value: unknown) => value === 'ground' || value === 'space';
export const isSetCode = (value: unknown) => setCodes.has(value as string);

export function isPrinting(value: unknown): boolean {
    if (value == null || typeof value !== 'object') {
        return false;
    }
    const { set, number, ...rest } = value as Record<string, unknown>;
    return isSetCode(set) && isCount(number) && (number as number) > 0 && Object.keys(rest).length === 0;
}

/** Whether a list of names is in alphabetical order, as the lists in an official file are. */
export function isSorted(list: readonly string[]): boolean {
    return list.every((name, index) => index === 0 || list[index - 1] <= name);
}

/** Whether a value is a plain object, such as `{ fr: 'Triompher' }`, rather than a list or null. */
export function isPlainObject(value: unknown): value is Record<string, unknown> {
    return value != null && typeof value === 'object' && !Array.isArray(value);
}

/** Whether a value gives a name in at least one language other than English, the languages in alphabetical order. */
export function isTranslatedNames(value: unknown): boolean {
    const languages = new Set<string>(translatedLanguages);
    return isPlainObject(value) && Object.keys(value).length > 0 && isSorted(Object.keys(value)) &&
      Object.entries(value).every(([language, name]) => languages.has(language) && isText(name));
}

export const basicRules = {
    text: { check: isText, expected: 'a non-empty string' },
    count: { check: isCount, expected: 'a whole number, 0 or more' },

    /** Power and HP: an upgrade's can be negative. */
    stat: { check: isWholeNumber, expected: 'a whole number' },
    aspects: { check: isListOf(aspects), expected: `a list of aspects (the Aspect enum in server/game/core/Constants.ts: ${[...aspects].join(', ')})` },
    traits: { check: isListOf(traits), expected: 'a list of traits, each in the Trait enum (server/game/core/Constants.ts)' },
    keywords: { check: isListOf(keywords), expected: 'a list of keywords without values, each in the KeywordName enum (server/game/core/Constants.ts)' },
    mockKeywords: { check: isMockKeywordList, expected: 'a list of keywords (the KeywordName enum in server/game/core/Constants.ts), each with any value as printed (\'raid 2\')' },
    type: { check: isCardType, expected: cardTypeNames.join(', ') },
    arena: { check: isArena, expected: 'ground or space' },
    setCode: { check: isSetCode, expected: `an upper-case set code the server knows (SwuSetId in server/utils/deck/SwuSetData.ts: ${[...setCodes].join(', ')})` },
    printing: { check: isPrinting, expected: 'a printing in a set the server knows: { set: \'SOR\', number: 5 }' },
    translatedNames: {
        check: isTranslatedNames,
        expected: `names by language, at least one, each a non-empty string, the languages in alphabetical order among ${translatedLanguages.join(', ')}`,
    },
} satisfies Record<string, IFieldRule>;

/** The problems with a record's fields, each a phrase that follows the record's name. Unknown fields are problems too. */
export function checkFields(value: unknown, fieldRules: FieldRules): string[] {
    if (!isPlainObject(value)) {
        return ['is not an object'];
    }

    const record = value as Record<string, unknown>;
    const problems = Object.keys(record)
        .filter((key) => !(key in fieldRules))
        .map((key) => `has an unknown field ${key}`);

    for (const [key, rule] of Object.entries(fieldRules)) {
        const field = record[key];
        if (field === undefined) {
            if (rule.required) {
                problems.push(`has no ${key}`);
            }
        } else if (!rule.check(field)) {
            problems.push(`has a ${key} that is not ${rule.expected}: ${JSON.stringify(field)}`);
        }
    }

    return problems;
}

/**
 * The problems with the fields a record of its type cannot have (`allowed` lists them by type), and with the fields
 * its type must have (`required`, by type).
 */
export function checkTypeFields(
    record: { type: string },
    typeSpecificFields: readonly string[],
    allowed: Record<string, readonly string[]>,
    required: Record<string, readonly string[]> = {}
): string[] {
    const fields = record as Record<string, unknown>;
    const allowedHere = new Set(allowed[record.type] ?? []);
    const problems = typeSpecificFields
        .filter((field) => fields[field] !== undefined && !allowedHere.has(field))
        .map((field) => `has a ${field}, which a card of type ${record.type} does not have`);

    for (const field of required[record.type] ?? []) {
        if (fields[field] === undefined) {
            problems.push(`has no ${field}, which a card of type ${record.type} needs`);
        }
    }

    return problems;
}

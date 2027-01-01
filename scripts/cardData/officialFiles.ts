// The files in card-data/official: how `fetch-cards` writes them, where each one goes, and what `generate-cards`
// checks when it reads them.
//
// official/sets.ts lists the sets the records have printings in, official/traitNames.ts the traits' names in the other
// languages, and official/<SET>/<NNN>-<internal name>.ts holds one FFG card record, named after its first printing.

import type { IOfficialCard, SetCode, TraitNameTranslations } from '../../card-data/defineCard';
import { officialTypeFields } from '../../card-data/defineCard';
import { cardFilePath, compareSetsByRelease, officialInternalName } from './cardRecord';
import { withChecksum } from './checksum';
import type { FieldRules } from './fieldRules';
import { basicRules, checkFields, checkTypeFields, isPlainObject, isPrinting, isSorted, isTraitName } from './fieldRules';

const header = '// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.';
const setsHeader = '// Written by `npm run fetch-cards`. Do not edit.';
const traitNamesHeader = '// Written by `npm run fetch-cards`. Do not edit: correct a name in card-data/patches/nameTranslations.ts instead.';

/** The path of the sets file, relative to card-data/official. */
export const setsFileName = 'sets.ts';

/** The path of the trait names file, relative to card-data/official. */
export const traitNamesFileName = 'traitNames.ts';

/** The fields of a record, in the order they are written. */
const officialCardRules: Record<keyof IOfficialCard, FieldRules[string]> = {
    id: { required: true, check: (value) => typeof value === 'string' && (/^\d{10}$/).test(value), expected: 'a string of 10 digits' },
    title: { ...basicRules.text, required: true },
    subtitle: basicRules.text,
    translatedTitles: basicRules.translatedNames,
    type: { ...basicRules.type, required: true },
    unique: { check: (value) => value === true, expected: 'true (left out for a card that is not unique)' },
    cost: basicRules.count,
    power: basicRules.stat,
    hp: basicRules.stat,
    arena: basicRules.arena,
    aspects: { ...basicRules.aspects, required: true },
    traits: { ...basicRules.traits, required: true },
    keywords: { ...basicRules.keywords, required: true },
    text: basicRules.text,
    deployBox: basicRules.text,
    epicAction: basicRules.text,
    pilotText: basicRules.text,
    printings: {
        required: true,
        check: (value) => Array.isArray(value) && value.length > 0 && value.every(isPrinting),
        expected: 'a non-empty list of printings ({ set: \'SOR\', number: 5 })',
    },
};

/** The fields only some types of record have. */
const typeSpecificFields = [...new Set(Object.values(officialTypeFields).flat())];

/** The lists written in alphabetical order, so a reordering by FFG changes no file. */
const sortedLists = ['aspects', 'traits', 'keywords'] as const;

// ############################# Writing #############################

const escapes: Record<string, string> = {
    '\\': '\\\\',
    '\'': '\\\'',
    '\n': '\\n',
    '\r': '\\r',
    '\t': '\\t',
};

/** A single-quoted string literal. */
export function quote(text: string): string {
    // eslint-disable-next-line no-control-regex
    const escaped = text.replace(/[\\'\u0000-\u001f\u007f\u2028\u2029]/g, (char) => escapes[char] ?? `\\u${char.charCodeAt(0).toString(16)
        .padStart(4, '0')}`);
    return `'${escaped}'`;
}

/** An object's key: as it is if it is a name, such as `fr`, and quoted otherwise. */
function objectKey(key: string): string {
    return (/^[A-Za-z_$][\w$]*$/).test(key) ? key : quote(key);
}

/**
 * A string, number or boolean literal, or a list or object of them, as it is written in a file of card-data/. An
 * object's keys keep their order.
 */
export function literal(value: unknown): string {
    if (typeof value === 'string') {
        return quote(value);
    }
    if (typeof value === 'number' || typeof value === 'boolean') {
        return String(value);
    }
    if (Array.isArray(value)) {
        return `[${value.map(literal).join(', ')}]`;
    }
    if (isPlainObject(value)) {
        return `{ ${Object.entries(value).map(([key, entry]) => `${objectKey(key)}: ${literal(entry)}`)
            .join(', ')} }`;
    }
    throw new Error(`Cannot write the value ${JSON.stringify(value)}`);
}

/** Where a record's file goes, relative to card-data/official: named after its first printing and internal name. */
export function officialCardPath(card: IOfficialCard): string {
    return cardFilePath(card.printings[0], officialInternalName(card));
}

/** The problems with a record's fields: each has to be valid, allowed for the record's type, and lists sorted. */
function checkRecord(card: unknown): string[] {
    const problems = checkFields(card, officialCardRules);
    if (problems.length > 0) {
        return problems;
    }

    const record = card as IOfficialCard;
    problems.push(...checkTypeFields(record, typeSpecificFields, officialTypeFields));
    for (const list of sortedLists) {
        if (!isSorted(record[list])) {
            problems.push(`has ${list} that are not in alphabetical order: ${JSON.stringify(record[list])}`);
        }
    }
    return problems;
}

/** The file `fetch-cards` writes for a record. */
export function renderOfficialCard(card: IOfficialCard): string {
    const problems = checkRecord(card);
    if (problems.length > 0) {
        throw new Error(`Cannot write the card record ${card.id}: it ${problems.join(', ')}`);
    }

    const lines = [
        'import { defineCard } from \'../../defineCard\';',
        '',
        'export default defineCard({',
    ];
    for (const key of Object.keys(officialCardRules) as (keyof IOfficialCard)[]) {
        const value = card[key];
        if (value === undefined) {
            continue;
        }

        if (key === 'printings') {
            lines.push('    printings: [');
            for (const printing of card.printings) {
                lines.push(`        { set: ${quote(printing.set)}, number: ${printing.number} },`);
            }
            lines.push('    ],');
        } else {
            lines.push(`    ${key}: ${literal(value)},`);
        }
    }
    lines.push('});', '');

    return withChecksum(header, lines.join('\n'));
}

/** The sets the records have printings in, in release order: what official/sets.ts lists. */
export function setsOf(records: IOfficialCard[]): SetCode[] {
    return [...new Set(records.flatMap((record) => record.printings.map((printing) => printing.set)))].sort(compareSetsByRelease);
}

/** The sets file `fetch-cards` writes. */
export function renderSets(sets: SetCode[]): string {
    const lines = [
        'import { defineSets } from \'../defineCard\';',
        '',
        'export default defineSets([',
        ...sets.map((code) => `    ${quote(code)},`),
        ']);',
        '',
    ];

    return withChecksum(setsHeader, lines.join('\n'));
}

/** The problems with the trait names of official/traitNames.ts, as `fetch-cards` writes them or as read. */
export function checkTraitNames(names: unknown): string[] {
    if (!isPlainObject(names)) {
        return ['is not an object'];
    }

    const problems: string[] = [];
    for (const [trait, translations] of Object.entries(names)) {
        if (!isTraitName(trait)) {
            problems.push(`has names for ${JSON.stringify(trait)}, which is not a trait the engine knows (the Trait enum in server/game/core/Constants.ts)`);
        } else if (!basicRules.translatedNames.check(translations)) {
            problems.push(`has names for ${trait} that are not ${basicRules.translatedNames.expected}: ${JSON.stringify(translations)}`);
        }
    }
    if (!isSorted(Object.keys(names))) {
        problems.push('has traits out of alphabetical order');
    }
    return problems;
}

/** The trait names file `fetch-cards` writes. */
export function renderTraitNames(names: TraitNameTranslations): string {
    const problems = checkTraitNames(names);
    if (problems.length > 0) {
        throw new Error(`Cannot write the trait names: they ${problems.join(', ')}`);
    }

    const lines = [
        'import { defineTraitNames } from \'../defineCard\';',
        '',
        'export default defineTraitNames({',
        ...Object.entries(names).map(([trait, translations]) => `    ${quote(trait)}: ${literal(translations)},`),
        '});',
        '',
    ];

    return withChecksum(traitNamesHeader, lines.join('\n'));
}

// ############################# Reading #############################

/** The problems with a record read from `filePath` (relative to card-data/official). */
export function checkOfficialCard(card: unknown, filePath: string): string[] {
    const problems = checkRecord(card);
    if (problems.length > 0) {
        return problems;
    }

    const expectedPath = officialCardPath(card as IOfficialCard);
    return expectedPath === filePath ? [] : [`should be named ${expectedPath}, after its first printing and title`];
}

/** The problems with the sets read from official/sets.ts. */
export function checkSets(sets: unknown): string[] {
    if (!Array.isArray(sets)) {
        return ['is not a list'];
    }

    const problems = sets
        .filter((code) => !basicRules.setCode.check(code))
        .map((code) => `has a set that is not ${basicRules.setCode.expected}: ${JSON.stringify(code)}`);
    const duplicates = sets.filter((code, index) => sets.indexOf(code) !== index);
    if (duplicates.length > 0) {
        problems.push(`lists ${duplicates.join(', ')} more than once`);
    }

    return problems;
}

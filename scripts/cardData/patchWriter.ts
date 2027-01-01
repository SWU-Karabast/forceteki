// Adds the patches reconciling a mock with its official card keeps (reconcile.ts) to the files in card-data/patches,
// as a person would write them: each a line or an entry in its file's object, in alphabetical order where the file
// keeps one, upgrade stats in the section for the card's type, and a leader's other side among the leaders whose back
// is a different character. The TypeScript parser finds the entries, and the new ones are inserted as text, so nothing
// else in a file changes. Each file is parsed again once changed, so one that would not load is never written.

import fs from 'fs';
import path from 'path';
import ts from 'typescript';
import type { CardTypeName } from '../../card-data/defineCard';
import type { CardPatches, ICardPatch } from '../../card-data/patches';
import { Aspect, KeywordName, Trait } from '../../server/game/core/Constants';
import type { IPatchAdditions } from './reconcile';

/** Where an entry goes in its object. */
enum Placement {

    /** In alphabetical order among the entries (of its section, if it names one). */
    Sorted = 'sorted',

    /** After the last entry. */
    Last = 'last',
}

/** An entry of a patch file's object: its key, and where it and its lines start and end. */
interface IObjectEntry {
    key: string;
    lineStart: number;
    lineEnd: number;

    /** Where the entry itself ends, before any comma after it. */
    end: number;

    /** The text of the last comment line before it in the object (`// Upgrades`), which names its section. */
    section: string | null;
}

/** The entries of an object a new one goes among. */
interface IEntryGroup {

    /** For messages. */
    description: string;
    includes: (entry: IObjectEntry) => boolean;
}

const allEntries: IEntryGroup = { description: 'the object', includes: () => true };

/** The entries before the first section comment. */
const firstEntries: IEntryGroup = { description: 'the entries before the first comment', includes: (entry) => entry.section == null };

function section(name: string): IEntryGroup {
    return { description: `section "// ${name}"`, includes: (entry) => entry.section === name };
}

/** The sections of upgradeStats.ts, by the card type they are for: the first a card has, else Units. */
const upgradeStatsSections: [CardTypeName, string][] = [
    ['upgrade', 'Upgrades'],
    ['leader', 'Leaders (Piloting)'],
    ['unit', 'Units'],
];

function upgradeStatsSection(types: readonly string[]): string {
    return (upgradeStatsSections.find(([type]) => types.includes(type)) ?? upgradeStatsSections[2])[1];
}

/** The enum each list field's values come from, for writing them as the patch files do (`Trait.Force`). */
const listFieldEnums: Record<string, { name: string; values: Record<string, string> }> = {
    aspects: { name: 'Aspect', values: Aspect },
    backSideAspects: { name: 'Aspect', values: Aspect },
    traits: { name: 'Trait', values: Trait },
    backSideTraits: { name: 'Trait', values: Trait },
    keywords: { name: 'KeywordName', values: KeywordName },
};

function quote(text: string): string {
    return `'${text.replace(/\\/g, '\\\\').replace(/'/g, '\\\'')
        .replace(/\n/g, '\\n')}'`;
}

function enumMember(enumName: string, values: Record<string, string>, value: string): string {
    const member = Object.keys(values).find((key) => values[key] === value);
    if (member == null) {
        throw new Error(`${value} is not a value of ${enumName}`);
    }
    return `${enumName}.${member}`;
}

function renderValue(field: string, value: unknown): string {
    const listEnum = listFieldEnums[field];
    if (listEnum != null && Array.isArray(value)) {
        return `[${value.map((item: string) => enumMember(listEnum.name, listEnum.values, item)).join(', ')}]`;
    }
    if (typeof value === 'string') {
        return quote(value);
    }
    if (typeof value === 'number' || typeof value === 'boolean' || value === null) {
        return String(value);
    }
    throw new Error(`A patch of ${field} cannot be written: ${JSON.stringify(value)}`);
}

function renderFieldPatch(name: string, patch: ICardPatch): string[] {
    const fields = Object.entries(patch.fields).map(([field, value]) => `${field}: ${renderValue(field, value)}`);
    const fieldLines = fields.length === 1
        ? [`        fields: { ${fields[0]} },`]
        : ['        fields: {', ...fields.map((field) => `            ${field},`), '        },'];

    return [`    ${quote(name)}: {`, `        reason: ${quote(patch.reason)},`, ...fieldLines, '    },'];
}

// ############################# Finding the entries #############################

function lineStartOf(text: string, position: number): number {
    return text.lastIndexOf('\n', position - 1) + 1;
}

function lineEndOf(text: string, position: number): number {
    const end = text.indexOf('\n', position);
    return end === -1 ? text.length : end + 1;
}

/** The object literal `export const <name> = { ... }` of a patch file. */
function findObject(source: ts.SourceFile, variableName: string, file: string): ts.ObjectLiteralExpression {
    for (const statement of source.statements) {
        if (!ts.isVariableStatement(statement)) {
            continue;
        }
        for (const declaration of statement.declarationList.declarations) {
            if (ts.isIdentifier(declaration.name) && declaration.name.text === variableName &&
              declaration.initializer != null && ts.isObjectLiteralExpression(declaration.initializer)) {
                return declaration.initializer;
            }
        }
    }
    throw new Error(`${file} has no object ${variableName}, so the patch cannot be added: add it by hand`);
}

function readEntries(text: string, object: ts.ObjectLiteralExpression, source: ts.SourceFile): IObjectEntry[] {
    let section: string | null = null;

    return object.properties.map((property) => {
        const comments = ts.getLeadingCommentRanges(text, property.pos) ?? [];
        const lastLineComment = comments.filter((comment) => comment.kind === ts.SyntaxKind.SingleLineCommentTrivia).pop();
        if (lastLineComment != null) {
            section = text.slice(lastLineComment.pos + 2, lastLineComment.end).trim();
        }

        const name = property.name;
        if (name == null || !(ts.isStringLiteral(name) || ts.isIdentifier(name))) {
            throw new Error(`an entry of ${source.fileName} has a key that is not a name`);
        }

        // an entry ends with its line, after its comma
        const start = property.getStart(source);
        return { key: name.text, lineStart: lineStartOf(text, start), lineEnd: lineEndOf(text, property.end), end: property.end, section };
    });
}

/** A patch file's object, parsed. */
interface IParsedObject {
    source: ts.SourceFile;
    object: ts.ObjectLiteralExpression;
    entries: IObjectEntry[];
}

/** The object `variableName` of a patch file's text, and its entries. */
function parseObject(text: string, file: string, variableName: string): IParsedObject {
    const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
    const object = findObject(source, variableName, file);
    return { source, object, entries: readEntries(text, object, source) };
}

/**
 * The text with an entry's lines put in among `candidates`: before `next`, else after the last candidate, else (with
 * no candidates) in the empty object.
 */
function placeLines(text: string, { source, object, entries }: IParsedObject, candidates: IObjectEntry[], next: IObjectEntry | undefined, lines: string[]): string {
    // the repository checks files out with LF (.gitattributes), but a file someone saved with CRLF keeps it
    const lineEnding = text.includes('\r\n') ? '\r\n' : '\n';
    const added = lines.map((line) => line + lineEnding).join('');

    if (next != null) {
        return text.slice(0, next.lineStart) + added + text.slice(next.lineStart);
    }

    if (candidates.length > 0) {
        const previous = candidates[candidates.length - 1];

        // the object's last entry may have no comma after it
        const comma = previous === entries[entries.length - 1] && !object.properties.hasTrailingComma ? ',' : '';
        return text.slice(0, previous.end) + comma + text.slice(previous.end, previous.lineEnd) + added + text.slice(previous.lineEnd);
    }

    // an empty object: the entry goes on the line before its closing brace, which goes on a line of its own if the
    // object is written on one line (`= {};`)
    const open = object.getStart(source);
    const close = object.getEnd() - 1;
    if (!text.slice(open, close).includes('\n')) {
        return text.slice(0, open + 1) + lineEnding + added + text.slice(close);
    }
    const position = lineStartOf(text, close);
    return text.slice(0, position) + added + text.slice(position);
}

/**
 * Adds an entry, given as its lines, to the object `variableName` of a patch file's text, among the entries of
 * `group`: in alphabetical order, or after the last. Throws, so nothing is written, if the file would not parse after.
 */
function insertEntry(text: string, file: string, variableName: string, key: string, lines: string[], placement: Placement, group: IEntryGroup = allEntries): string {
    const parsed = parseObject(text, file, variableName);
    const { entries } = parsed;

    if (entries.some((entry) => entry.key === key)) {
        throw new Error(`${file} already has ${key}: resolve it by hand`);
    }

    const candidates = entries.filter(group.includes);
    if (group !== allEntries && candidates.length === 0) {
        throw new Error(`${file} has no entry in ${group.description} to put ${key} beside: add the patch by hand`);
    }

    const next = placement === Placement.Sorted ? candidates.find((entry) => entry.key > key) : undefined;
    const changed = placeLines(text, parsed, candidates, next, lines);

    const { diagnostics = [] } = ts.transpileModule(changed, { fileName: file, reportDiagnostics: true });
    const keys = diagnostics.length > 0 ? [] : parseObject(changed, file, variableName).entries.map((entry) => entry.key);
    if (keys.length !== entries.length + 1 || !keys.includes(key)) {
        throw new Error(`${file} would not be well formed with ${key} added (${diagnostics.map((diagnostic) => ts.flattenDiagnosticMessageText(diagnostic.messageText, ' ')).join('; ') || 'its entries are not as expected'}): add the patch by hand`);
    }
    return changed;
}

// ############################# Writing the additions #############################

/**
 * The patch files' new text with the additions, by absolute path: only the files that change. `typesOf` gives a card's
 * types, for the section of upgradeStats.ts its stats go in.
 */
export function renderPatchAdditions(patchesFolder: string, additions: IPatchAdditions, typesOf: (internalName: string) => readonly string[]): Map<string, string> {
    const files = new Map<string, string>();
    const edit = (fileName: string, change: (text: string, file: string) => string) => {
        const file = path.join(patchesFolder, fileName);
        files.set(file, change(files.get(file) ?? fs.readFileSync(file, 'utf8'), file));
    };
    const sortedKeys = (entries: object) => Object.keys(entries).sort();

    for (const key of sortedKeys(additions.nameCorrections)) {
        const { reason, title } = additions.nameCorrections[key];
        edit('nameCorrections.ts', (text, file) => insertEntry(text, file, 'nameCorrections', key, [`    ${quote(key)}: { reason: ${quote(reason)}, title: ${quote(title)} },`], Placement.Last));
    }

    const cardCorrections: CardPatches = additions.cardCorrections;
    for (const key of sortedKeys(cardCorrections)) {
        edit('cardCorrections.ts', (text, file) => insertEntry(text, file, 'cardCorrections', key, renderFieldPatch(key, cardCorrections[key]), Placement.Last));
    }

    const specialLeaders: CardPatches = additions.specialLeaders;
    for (const key of sortedKeys(specialLeaders)) {
        edit('specialLeaders.ts', (text, file) => insertEntry(text, file, 'specialLeaders', key, renderFieldPatch(key, specialLeaders[key]), Placement.Last, firstEntries));
    }

    for (const key of sortedKeys(additions.duplicateAspects)) {
        const aspects = renderValue('aspects', additions.duplicateAspects[key].fields.aspects);
        edit('duplicateAspects.ts', (text, file) => insertEntry(text, file, 'duplicateAspects', key, [`    ${quote(key)}: aspectPatch(${aspects}),`], Placement.Sorted));
    }

    for (const key of sortedKeys(additions.upgradeStats)) {
        const [power, hp] = additions.upgradeStats[key];
        const statsSection = section(upgradeStatsSection(typesOf(key)));
        edit('upgradeStats.ts', (text, file) => insertEntry(text, file, 'upgradeStats', key, [`    ${quote(key)}: [${power}, ${hp}],`], Placement.Sorted, statsSection));
    }

    return files;
}

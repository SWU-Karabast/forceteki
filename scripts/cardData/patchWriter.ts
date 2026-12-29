// Adds the patches reconciling a mock with its official card keeps (reconcile.ts) to the files in card-data/patches,
// as a person would write them: each a line or an entry in its file's object, in alphabetical order where the file
// keeps one, and upgrade stats in the section for the card's type. The TypeScript parser finds the entries, and the new
// ones are inserted as text, so nothing else in a file changes.

import fs from 'fs';
import path from 'path';
import ts from 'typescript';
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

/** An entry of a patch file's object: its key, and where its lines start and end. */
interface IObjectEntry {
    key: string;
    lineStart: number;
    lineEnd: number;

    /** The text of the last comment line before it in the object (`// Upgrades`), which names its section. */
    section: string | null;
}

/** The sections of upgradeStats.ts, by card type. */
const upgradeStatsSections: Record<string, string> = {
    upgrade: 'Upgrades',
    leader: 'Leaders (Piloting)',
    unit: 'Units',
};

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
        return { key: name.text, lineStart: lineStartOf(text, start), lineEnd: lineEndOf(text, property.end), section };
    });
}

/**
 * Adds an entry, given as its lines, to the object `variableName` of a patch file's text. With a section, the entry
 * goes in alphabetical order among that section's entries; sorted without one, among all of them.
 */
function insertEntry(text: string, file: string, variableName: string, key: string, lines: string[], placement: Placement, section: string | null = null): string {
    const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
    const object = findObject(source, variableName, file);
    const entries = readEntries(text, object, source);

    if (entries.some((entry) => entry.key === key)) {
        throw new Error(`${file} already has ${key}: resolve it by hand`);
    }

    let position: number;
    const candidates = section == null ? entries : entries.filter((entry) => entry.section === section);
    if (section != null && candidates.length === 0) {
        throw new Error(`${file} has no section "// ${section}" for ${key}: add the patch by hand`);
    }

    const next = placement === Placement.Sorted ? candidates.find((entry) => entry.key > key) : undefined;
    if (next != null) {
        position = next.lineStart;
    } else if (candidates.length > 0) {
        position = candidates[candidates.length - 1].lineEnd;
    } else {
        // an empty object: the entry goes on the line before its closing brace
        position = lineStartOf(text, object.getEnd() - 1);
    }

    // the repository checks files out with LF (.gitattributes), but a file someone saved with CRLF keeps it
    const lineEnding = text.includes('\r\n') ? '\r\n' : '\n';
    return text.slice(0, position) + lines.map((line) => line + lineEnding).join('') + text.slice(position);
}

// ############################# Writing the additions #############################

/**
 * The patch files' new text with the additions, by absolute path: only the files that change. `typeOf` gives a card's
 * type, for the section of upgradeStats.ts its stats go in.
 */
export function renderPatchAdditions(patchesFolder: string, additions: IPatchAdditions, typeOf: (internalName: string) => string): Map<string, string> {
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

    for (const key of sortedKeys(additions.duplicateAspects)) {
        const aspects = renderValue('aspects', additions.duplicateAspects[key].fields.aspects);
        edit('duplicateAspects.ts', (text, file) => insertEntry(text, file, 'duplicateAspects', key, [`    ${quote(key)}: aspectPatch(${aspects}),`], Placement.Sorted));
    }

    for (const key of sortedKeys(additions.upgradeStats)) {
        const [power, hp] = additions.upgradeStats[key];
        const section = upgradeStatsSections[typeOf(key)] ?? upgradeStatsSections.unit;
        edit('upgradeStats.ts', (text, file) => insertEntry(text, file, 'upgradeStats', key, [`    ${quote(key)}: [${power}, ${hp}],`], Placement.Sorted, section));
    }

    return files;
}

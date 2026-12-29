// When an official card replaces a mock, the card's implementation has to take the official card's id: a mock's id is
// its internal name followed by `-id`. If the card's name changed too, the implementation and its specs take the new
// internal name. Renaming the class, its file and the `context` properties of its specs is left to a person, since
// those names are chosen by people: what to rename is listed.

import fs from 'fs';
import path from 'path';
import { listFiles } from './files';

/** A mock replaced by an official card. */
export interface IReplacedMockIds {

    /** The mock's internal name, from which its id was made. */
    mockName: string;
    officialId: string;
    officialName: string;
}

export interface IImplementationEdits {

    /** New text, by absolute path: only files that change. */
    files: Map<string, string>;

    /** What a person still has to do, file by file. */
    todo: string[];
}

function escapeRegExp(text: string): string {
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** The names a spec's `context` gives a card (test/helpers/GameStateBuilder.js internalNameToPropertyNames). */
export function contextPropertyNames(internalName: string): string[] {
    const [title, subtitle] = internalName.split('#');
    const names = subtitle ? [title, `${title}-${subtitle}`] : [title];

    return names.map((name) => {
        const [first, ...rest] = name.split('-');
        return ((/^\d/).test(first) ? '_' : '') + first + rest.map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join('');
    });
}

/** A class name for a card: its internal name's words, each capitalized (`OshaReluctantDetective`). */
function className(internalName: string): string {
    const name = internalName.split(/[-#]/).map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join('');
    return (/^\d/).test(name) ? `_${name}` : name;
}

/**
 * The edits that give each replaced mock's implementation the official card's id, and its new internal name to the
 * implementation and its specs, with what is left for a person. `root` is the repository's.
 */
export function planImplementationEdits(root: string, replaced: IReplacedMockIds[]): IImplementationEdits {
    const files = new Map<string, string>();
    const todo: string[] = [];
    if (replaced.length === 0) {
        return { files, todo };
    }

    const read = (file: string) => files.get(file) ?? fs.readFileSync(file, 'utf8');
    const relative = (file: string) => path.relative(root, file).split(path.sep)
        .join('/');

    const cardsFolder = path.join(root, 'server/game/cards');
    const specsFolder = path.join(root, 'test/server/cards');
    const cardFiles = listFiles(cardsFolder).filter((file) => file.endsWith('.ts'))
        .map((file) => path.join(cardsFolder, file));
    const specFiles = listFiles(specsFolder).filter((file) => file.endsWith('.spec.ts'))
        .map((file) => path.join(specsFolder, file));

    for (const { mockName, officialId, officialName } of replaced) {
        const idPattern = new RegExp(`(\\bid:\\s*)(['"])${escapeRegExp(mockName)}-id\\2`, 'g');
        const implementations = cardFiles.filter((file) => read(file).search(idPattern) !== -1);
        const renamed = officialName !== mockName;

        for (const file of implementations) {
            let text = read(file).replace(idPattern, `$1'${officialId}'`);
            if (renamed) {
                text = text.replace(new RegExp(`(\\binternalName:\\s*)(['"])${escapeRegExp(mockName)}\\2`, 'g'), `$1'${officialName}'`);
                if (path.basename(file, '.ts').replace(/-/g, '') !== className(officialName).replace(/^_+/, '')) {
                    todo.push(`${relative(file)}: the card is ${officialName} now, so rename the class and the file (${className(officialName)}, say) and its spec's`);
                }
            }
            files.set(file, text);
        }

        if (!renamed) {
            continue;
        }

        const namePattern = new RegExp(`(['"])${escapeRegExp(mockName)}\\1`, 'g');
        const oldProperties = contextPropertyNames(mockName);
        const newProperties = contextPropertyNames(officialName);
        for (const file of specFiles.filter((spec) => read(spec).search(namePattern) !== -1)) {
            files.set(file, read(file).replace(namePattern, `'${officialName}'`));

            const renamedProperties = oldProperties
                .map((property, index) => ({ from: property, to: newProperties[index] }))
                .filter(({ from, to }) => to != null && from !== to && read(file).search(new RegExp(`\\b${escapeRegExp(from)}\\b`)) !== -1);
            if (renamedProperties.length > 0) {
                todo.push(`${relative(file)}: rename ${renamedProperties.map(({ from, to }) => `context.${from} to context.${to}`).join(', ')}`);
            }
        }

        // anything else naming the card, such as a scenario spec or a test game setup (capture-states --update
        // rewrites the captured states)
        for (const folder of ['server', 'test']) {
            const absoluteFolder = path.join(root, folder);
            for (const file of listFiles(absoluteFolder)) {
                const absolute = path.join(absoluteFolder, file);
                if ((/\.(ts|js|json)$/).test(file) && !(/^(json|stateCaptures)\//).test(file) && !files.has(absolute) && fs.readFileSync(absolute, 'utf8').search(namePattern) !== -1) {
                    todo.push(`${relative(absolute)}: names ${mockName}, which is ${officialName} now`);
                }
            }
        }
    }

    return { files, todo };
}

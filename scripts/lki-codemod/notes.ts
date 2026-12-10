/**
 * The comments the codemod writes where it leaves something on the old pattern on purpose (plan, working agreement
 * "An exemption made during the migration says that it is temporary"). Each says so, what will change it, and
 * points to the migration guide. A rerun finds them by their marker and does not write them twice.
 */

import type { SourceFile } from 'ts-morph';

export const NOTE_MARKER = 'LKI migration, temporary:';
export const MIGRATION_GUIDE = 'long-term-project-docs/lki-migration-guide.md';

/** `a`, `a and b`, `a, b and c`. */
function list(items: string[]): string {
    return items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

/**
 * The note above a guard kept on the live card: which checks stay, and the live uses they narrow the card for.
 * Returns the comment's lines, without indentation.
 */
export function keptGuardNote(checks: string[], uses: string[]): string[] {
    const plural = checks.length > 1;
    const quoted = checks.map((check) => `\`${check}\``);
    return [
        `// ${NOTE_MARKER} ${list(quoted)} ${plural ? 'stay' : 'stays'} on the live card to narrow it for ${list(uses) || 'a use that needs a card'}.`,
        `// Phase 4 moves ${plural ? 'them' : 'it'} onto the view (${MIGRATION_GUIDE}, "Checks kept on the live card").`
    ];
}

/**
 * The note above any other read the codemod leaves on the live card: optional chaining it cannot keep, a rewrite that
 * does not compile, or a method `cardStates` cannot reach. Takes each read with why it stays, and returns the
 * comment's lines, without indentation.
 */
export function leftReadNote(reads: { read: string; why: string }[]): string[] {
    const reasons = new Map<string, string[]>();
    for (const { read, why } of reads) {
        const quoted = `\`${read}\``;
        const same = reasons.get(why) ?? [];
        if (!same.includes(quoted)) {
            reasons.set(why, [...same, quoted]);
        }
    }
    const lines = [...reasons].map(([why, quoted]) => `${list(quoted)} ${quoted.length > 1 ? 'stay' : 'stays'} on the live card: ${why}.`);
    const plural = [...reasons.values()].flat().length > 1;
    return [
        `// ${NOTE_MARKER} ${lines[0]}`,
        ...lines.slice(1).map((line) => `// ${line}`),
        `// Phase 4 moves ${plural ? 'them' : 'it'} onto the view by hand (${MIGRATION_GUIDE}, "Other reads left on the live card").`
    ];
}

/**
 * The note above the class of a card file the codemod skips because it creates a delayed effect. A selector in it
 * reads its candidate directly, as everywhere else (D-38), so nothing in it is fixed by hand before phase 4.
 */
export const DELAYED_EFFECT_NOTE = [
    `// ${NOTE_MARKER} this card creates a delayed effect, which runs in a later action (SC-20), so the`,
    '// codemod skips it and its reads of cards stay on the live card. Phase 4 migrates them by hand',
    `// (${MIGRATION_GUIDE}, "Files the codemod skips").`
];

/**
 * The text of a delayed-effect file with its note above the card class, or `null` when it already has one or has no
 * default-exported class.
 */
export function withDelayedEffectNote(sourceFile: SourceFile): string | null {
    const text = sourceFile.getFullText();
    const cardClass = sourceFile.getClasses().find((declaration) => declaration.isDefaultExport());
    if (!cardClass || text.includes(DELAYED_EFFECT_NOTE[0])) {
        return null;
    }
    const at = cardClass.getStart(true);
    return `${text.slice(0, at)}${DELAYED_EFFECT_NOTE.join('\n')}\n${text.slice(at)}`;
}

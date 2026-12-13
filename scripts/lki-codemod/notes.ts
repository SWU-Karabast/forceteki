/**
 * The comments the codemod writes where it leaves something on the old pattern on purpose (plan, working agreement
 * "An exemption made during the migration says that it is temporary"). Each says so, what will change it, and
 * points to the migration guide. A rerun finds a note above a read by its subject, the read it quotes at the start of
 * a line ({@link isNotedIn}), and the note above a delayed effect's class by its text, and does not write either twice.
 */

import type { SourceFile } from 'ts-morph';

export const NOTE_MARKER = 'LKI migration, temporary:';
export const MIGRATION_GUIDE = 'long-term-project-docs/lki-migration-guide.md';

/**
 * The kinds of note above a read left on the live card, each from a section of the migration guide (a member the views
 * do not have is under "Other reads left on the live card"), and in the guide's order, which is the order they go in
 * above one statement or property ({@link notesFor}).
 */
export enum NoteKind {

    /** A kind check kept to narrow the live card for a use after it ("Checks kept on the live card"). */
    KeptGuard = 'check kept on the live card',

    /** A card-valued member whose value is used as a card ("Card-valued members used as cards"). */
    CardValued = 'card-valued member used as a card',

    /** Optional chaining the rewrite cannot keep, a rewrite that does not compile, or a read out of reach of `cardStates`. */
    LeftRead = 'other read left on the live card',

    /** A member of `Card` the views do not have, such as `canAttach()` (under "Other reads left on the live card"). */
    MissingMember = 'member the views do not have',

    /**
     * A read of the legacy last-known information: `event.lastKnownInformation`, an attack event's
     * `attackerLastKnownInformation` or `defendersLastKnownInformation`, or a value of its type ("The legacy last-known
     * information").
     */
    LegacyLki = 'legacy last-known information',

    /**
     * `inPlayId`, `mostRecentInPlayId` or `identityId` on a card, which tells copies apart by hand ("In-play ids compared
     * by hand").
     */
    InPlayId = 'in-play id compared by hand'
}

/**
 * How the value of a card-valued member left on the live card is used, which is why the view cannot give it there: on
 * the views it is a reference (`ICardReference`), or references.
 */
export enum CardValuedUse {

    /** A property of a system's properties (`target: context.source.parentCard`): systems take cards. */
    System = 'handed to a system',

    /** Compared with a card (`===`, `!==`, …), or searched for among cards (`includes(…)`, `indexOf(…)`). */
    Compared = 'compared with cards',

    /** Its cards searched for a card (`context.source.upgrades.includes(card)`). */
    Searched = 'its cards searched for a card',

    /**
     * The card state getter's argument, `cardStates.getLastKnownProperties(context.source.parentCard)`, as the codemod
     * writes a read of the card such a member gives: read through the getter like any other read, so it needs no note.
     */
    Getter = 'read through the getter',

    /** A local's initial value (`const parent = context.source.parentCard;`), which the codemod does not follow. */
    Kept = 'kept in a local',

    /** Anything else: returned, handed to a function, or a member read on it that the views do not have. */
    Other = 'used as a card'
}

/** Why a member of `Card` read on a card stays on the live card as one the views do not have. */
export enum MissingMemberReason {

    /** The views have no member of its name (`canAttach()`). */
    Absent = 'the views have no member of its name',

    /**
     * A field the views name for another value (`rawPrintedMembers`): a unit's `printedPower` before any override of its
     * printed attributes, where the views' `printedPower` has the override.
     */
    BeforeOverrides = 'the value before overrides'
}

/**
 * The card-valued members read on the same card in the same function as one used as a card, which stay on the live
 * card with it: the card, as its note quotes it, and how many of them there are.
 */
interface ICompanions {
    readonly receiver: string;
    readonly count: number;
}

interface IKeptGuardEntry {
    readonly kind: NoteKind.KeptGuard;
    readonly read: string;

    /** The live uses the check narrows the card for. */
    readonly uses: readonly string[];
}

/** A card-valued member used as a card, for its note. */
interface ICardValuedEntry {
    readonly kind: NoteKind.CardValued;
    readonly read: string;
    readonly use: CardValuedUse.System | CardValuedUse.Compared | CardValuedUse.Searched | CardValuedUse.Kept | CardValuedUse.Other;

    /**
     * Whether what uses it takes cards, not a card: its value is still cards where it is used (`upgrades`, but not one of
     * them found with `find(…)`), or a system is given it in an array.
     */
    readonly cards: boolean;

    /** For one handed to a system: where the call that makes the system starts, which tells two systems apart. */
    readonly system: number | null;
    readonly companions: ICompanions | null;
}

interface ILeftReadEntry {
    readonly kind: NoteKind.LeftRead;
    readonly read: string;
    readonly why: string;
}

interface IMissingMemberEntry {
    readonly kind: NoteKind.MissingMember;
    readonly read: string;
    readonly reason: MissingMemberReason;
}

interface ILegacyLkiEntry {
    readonly kind: NoteKind.LegacyLki;
    readonly read: string;
}

interface IInPlayIdEntry {
    readonly kind: NoteKind.InPlayId;
    readonly read: string;
}

/**
 * One read left on the live card above a statement or property, for its note. Each quotes the read as the code below
 * has it, with a call of the member it reads as `()`, without its arguments.
 */
export type NoteEntry = IKeptGuardEntry | ICardValuedEntry | ILeftReadEntry | IMissingMemberEntry | ILegacyLkiEntry | IInPlayIdEntry;

type EntryOf<K extends NoteKind> = Extract<NoteEntry, { kind: K }>;

/** A note: its kind, and its lines, without indentation. */
export interface INote {
    readonly kind: NoteKind;
    readonly lines: readonly string[];
}

/** `a`, `a and b`, `a, b and c`. */
function list(items: string[]): string {
    return items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

/** Each read once, in backticks, in the order they come. */
function quoted(reads: readonly string[]): string[] {
    return [...new Set(reads)].map((read) => `\`${read}\``);
}

/** A note's lines: the first after the marker, then the last, which says what changes it and where the guide says so. */
function noteLines(lines: string[], last: string): string[] {
    return [`// ${NOTE_MARKER} ${lines[0]}`, ...lines.slice(1).map((line) => `// ${line}`), `// ${last}`];
}

/**
 * Code a note quotes, on one line: a `//` comment cannot go on to the next. A line break after an opening bracket, or
 * before a closing one or a member access, goes; any other becomes a space.
 */
export function onOneLine(code: string): string {
    return code.replace(/([([])\s*\n\s*/g, '$1')
        .replace(/\s*\n\s*(?=[)\].]|\?\.)/g, '')
        .replace(/\s*\n\s*/g, ' ');
}

/**
 * What a line of a note says of its subjects, after them: every note the codemod writes above a read, and the sweep's by
 * hand above a read left on the live card, says one of these of the reads it is about.
 */
const SUBJECTS = /^(`.*?`) (?:stays? on the live card|reads? the legacy last-known information)\b/;

/**
 * The subjects of a note, the code it quotes at the start of a line before what the line says of it, one list for each
 * line: `` `a`, `b` and `c` ``. Not the uses a kept guard's note names after it, nor the receiver an untyped read's note
 * names. Taken up to the words after the subjects, since a quote can hold a backtick of its own (a template literal).
 */
function subjectsOf(note: string): string[] {
    return note.split('\n').map((line) => line.replace(/^\s*\/\/\s*/, '').replace(NOTE_MARKER, '')
        .trim())
        .map((text) => SUBJECTS.exec(text)?.[1])
        .filter((subjects) => subjects !== undefined);
}

/** Whether a note is about a read, as the note would quote it: one of its subjects. */
export function isNotedIn(note: string, read: string): boolean {
    return subjectsOf(note).some((subjects) => subjects.includes(`\`${read}\``));
}

/**
 * The note above a guard kept on the live card: which checks stay, and the live uses they narrow the card for, which
 * decide when D-40 moves them onto the view. Returns the comment's lines, without indentation.
 */
function keptGuardNote(entries: IKeptGuardEntry[]): string[] {
    const checks = quoted(entries.map((entry) => entry.read));
    const uses = [...new Set(entries.flatMap((entry) => entry.uses))];
    const plural = checks.length > 1;
    return noteLines(
        [`${list(checks)} ${plural ? 'stay' : 'stays'} on the live card to narrow it for ${list(uses) || 'a use that needs a card'}.`],
        `D-40 moves ${plural ? 'them onto the view with the uses they narrow for' : 'it onto the view with the use it narrows for'} ` +
        `(${MIGRATION_GUIDE}, "Checks kept on the live card").`
    );
}

/**
 * The note above any other read the codemod leaves on the live card: optional chaining it cannot keep, a rewrite that
 * does not compile, or a method `cardStates` cannot reach. Takes each read with why it stays, and returns the
 * comment's lines, without indentation.
 */
function leftReadNote(entries: ILeftReadEntry[]): string[] {
    const reasons = new Map<string, string[]>();
    for (const { read, why } of entries) {
        reasons.set(why, [...(reasons.get(why) ?? []), read]);
    }
    const subjects = [...reasons].map(([why, same]) => ({ why, same: quoted(same) }));
    const lines = subjects.map(({ why, same }) => `${list(same)} ${same.length > 1 ? 'stay' : 'stays'} on the live card: ${why}.`);
    const plural = subjects.flatMap(({ same }) => same).length > 1;
    return noteLines(lines, `D-40 moves ${plural ? 'them' : 'it'} onto the view before its flip (${MIGRATION_GUIDE}, "Other reads left on the live card").`);
}

/** Why card-valued members used the same way, above one statement or property, stay on the live card. */
function cardValuedReason(line: ICardValuedEntry[]): string {
    const plural = quoted(line.map((entry) => entry.read)).length > 1;
    const cards = line.some((entry) => entry.cards);
    switch (line[0].use) {
        case CardValuedUse.System: {
            // a system given more than one of them, in an array or as two of its properties, takes cards
            const systems = new Set(line.map((entry) => entry.system)).size;
            const taken = cards || (plural && systems === 1) ? 'cards' : 'a card';
            return `${plural ? 'they are' : 'it is'} handed to ${systems > 1 ? `systems, which take ${taken}` : `a system, which takes ${taken}`}`;
        }
        case CardValuedUse.Compared:
            return `${plural ? 'they are' : 'it is'} compared with cards, which a reference never equals`;
        case CardValuedUse.Searched:
            return `${plural ? 'their' : 'its'} cards are compared with ${line.length > 1 ? 'cards' : 'a card'}, which a reference never equals`;
        case CardValuedUse.Kept:
            return `${plural ? 'they are kept in locals' : 'it is kept in a local'}, which the codemod does not follow`;
        default:
            if (plural) {
                return 'they are used as cards, where the views give references';
            }
            return cards ? 'it is used as cards, where the view gives references' : 'it is used as a card, where the view gives a reference';
    }
}

/**
 * The notes above card-valued members used as cards: one for each step of D-40 that ends a use (systems that take a
 * reference, after which it moves the member onto the view; its flip, which compares references), and one for any
 * other use, which D-40 moves onto the view before its flip. Reads used the same way share a line, apart from
 * those that name the card-valued members staying with them, which share one with their group.
 */
function cardValuedNotes(entries: ICardValuedEntry[]): string[][] {
    const notes: string[][] = [];
    const changes: { uses: ICardValuedEntry['use'][]; last: (plural: boolean) => string }[] = [
        { uses: [CardValuedUse.System], last: (plural) => `D-40 lets systems take a reference and moves ${plural ? 'them' : 'it'} onto the view` },
        { uses: [CardValuedUse.Compared, CardValuedUse.Searched], last: () => 'D-40\'s flip compares references instead' },
        { uses: [CardValuedUse.Kept, CardValuedUse.Other], last: (plural) => `D-40 moves ${plural ? 'them' : 'it'} onto the view before its flip` }
    ];
    for (const change of changes) {
        const same = entries.filter((entry) => change.uses.includes(entry.use));
        if (same.length === 0) {
            continue;
        }
        const lines = new Map<string, ICardValuedEntry[]>();
        for (const entry of same) {
            const key = `${entry.use}|${entry.companions ? `${entry.companions.receiver}|${entry.companions.count}` : ''}`;
            lines.set(key, [...(lines.get(key) ?? []), entry]);
        }
        const text = [...lines.values()].map((line) => {
            const subjects = quoted(line.map((entry) => entry.read));
            const plural = subjects.length > 1;
            const companions = line[0].companions;
            let staying = '';
            if (companions) {
                const members = companions.count > 1 ? 'members' : 'member';
                staying = `, so the card-valued ${members} read on \`${companions.receiver}\` elsewhere in the same function ${companions.count > 1 ? 'stay' : 'stays'} ` +
                  `with ${plural ? 'them' : 'it'}`;
            }
            return `${list(subjects)} ${plural ? 'stay' : 'stays'} on the live card: ${cardValuedReason(line)}${staying}.`;
        });
        const plural = quoted(same.map((entry) => entry.read)).length > 1;
        notes.push(noteLines(text, `${change.last(plural)} (${MIGRATION_GUIDE}, "Card-valued members used as cards").`));
    }
    return notes;
}

/** The note above members the views do not have, as the ability queries under "Coming next" in the guide, with a line for each reason. */
function missingMemberNote(entries: IMissingMemberEntry[]): string[] {
    const reasons = new Map<MissingMemberReason, string[]>();
    for (const { read, reason } of entries) {
        reasons.set(reason, [...(reasons.get(reason) ?? []), read]);
    }
    const lines = [...reasons].map(([reason, reads]) => {
        const subjects = quoted(reads);
        const plural = subjects.length > 1;
        const why = reason === MissingMemberReason.BeforeOverrides
            ? `${plural ? 'they are the values' : 'it is the value'} before overrides, which the views do not have`
            : `the views do not have ${plural ? 'them' : 'it'}`;
        return `${list(subjects)} ${plural ? 'stay' : 'stays'} on the live card: ${why}.`;
    });
    const plural = quoted(entries.map((entry) => entry.read)).length > 1;
    return noteLines(lines, `D-40 gives ${plural ? 'each' : 'it'} a member or a getter call before its flip (${MIGRATION_GUIDE}, "Other reads left on the live card").`);
}

/** The note above reads of the legacy last-known information, which the getter replaces. */
function legacyLkiNote(entries: ILegacyLkiEntry[]): string[] {
    const subjects = quoted(entries.map((entry) => entry.read));
    const plural = subjects.length > 1;
    return noteLines(
        [`${list(subjects)} ${plural ? 'read' : 'reads'} the legacy last-known information, which the getter replaces.`],
        `Phase 4 reads ${plural ? 'them' : 'it'} through the getter instead (${MIGRATION_GUIDE}, "The legacy last-known information").`
    );
}

/** The note above in-play ids, with which card code tells copies apart by hand. */
function inPlayIdNote(entries: IInPlayIdEntry[]): string[] {
    const subjects = quoted(entries.map((entry) => entry.read));
    const plural = subjects.length > 1;
    return noteLines(
        [`${list(subjects)} ${plural ? 'stay' : 'stays'} on the live card: ${plural ? 'they tell' : 'it tells'} copies apart by hand, and the views have no in-play id.`],
        `D-40's flip compares references instead (${MIGRATION_GUIDE}, "In-play ids compared by hand").`
    );
}

/** The notes of each kind for its entries above one statement or property, each as its lines. */
const NOTES_OF_KIND: { readonly [K in NoteKind]: (entries: EntryOf<K>[]) => string[][] } = {
    [NoteKind.KeptGuard]: (entries) => [keptGuardNote(entries)],
    [NoteKind.CardValued]: cardValuedNotes,
    [NoteKind.LeftRead]: (entries) => [leftReadNote(entries)],
    [NoteKind.MissingMember]: (entries) => [missingMemberNote(entries)],
    [NoteKind.LegacyLki]: (entries) => [legacyLkiNote(entries)],
    [NoteKind.InPlayId]: (entries) => [inPlayIdNote(entries)]
};

function notesOfKind<K extends NoteKind>(kind: K, entries: readonly NoteEntry[]): INote[] {
    const same = entries.filter((entry): entry is EntryOf<K> => entry.kind === kind);
    return same.length === 0 ? [] : NOTES_OF_KIND[kind](same).map((lines) => ({ kind, lines }));
}

/**
 * The notes above one statement or property, for the reads in it left on the live card: one for each kind, in the
 * order of {@link NoteKind}, and for card-valued members one for each change that ends their use. Each kind keeps its
 * own last line, so notes of two kinds are never merged.
 */
export function notesFor(entries: readonly NoteEntry[]): INote[] {
    return Object.values(NoteKind).flatMap((kind) => notesOfKind(kind, entries));
}

/**
 * The note above the class of a card file the codemod skips because it creates a delayed effect. A selector in it
 * reads its candidate directly, as everywhere else (D-38). D-40 converts its reads of cards by hand as it types each
 * channel (C5, C6), changing nothing, and phase 4 migrates the card by hand, as the note says.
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

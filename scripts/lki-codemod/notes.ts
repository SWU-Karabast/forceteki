/**
 * The comments the codemod writes where it leaves something on the old pattern on purpose (plan, working agreement
 * "An exemption made during the migration says that it is temporary"). Each says so, what will change it, and
 * points to the migration guide, and then shows roughly what the code reads once D-40 is done (its final form), or
 * says that this is not known yet. A rerun finds a note above a read by its subject, the read it quotes at the start
 * of a line ({@link isNotedIn}), and the note above a delayed effect's class by its first line, and does not write
 * either twice; it never reads the final-form line.
 */

import type { SourceFile } from 'ts-morph';

export const NOTE_MARKER = 'LKI migration, temporary:';
export const MIGRATION_GUIDE = 'long-term-project-docs/lki-migration-guide.md';

/** The start of a note's final-form line where the final form is known. */
export const FINAL_FORM = 'Final form, roughly:';

/** The start of a note's final-form line where what the code becomes hangs on a decision not made yet. */
export const FINAL_FORM_UNKNOWN = 'Final form: not known yet:';

/** A note's final-form line, in a file. */
export const FINAL_FORM_LINE = /^\s*\/\/ Final form\b/;

/** The end of a note's line that points to the migration guide, which its final-form line comes right after. */
export const GUIDE_POINTER = new RegExp(String.raw`\(${MIGRATION_GUIDE.replace(/[./]/g, '\\$&')}, "[^"]+"\)\.$`);

/** Why the final form of a read is not known yet: the decision it hangs on. */
export enum FinalFormUnknown {

    /** A read out of reach of `cardStates`, as in `setupStateWatchers` or an override of an engine method. */
    OutOfReach = 'no decision gives this code the getter (the decisions doc\'s open decision on the codemod\'s note on a read in engine code in a card file)',

    /** A member of `Card` the views do not have, for which D-40 names no member or getter call (`getBountyKeywords()`). */
    MemberOrGetterCall = 'D-40 has not decided its member or getter call',

    /** An attack event's `defendersLastKnownInformation`, which nothing in the engine reads. */
    Defenders = '`defendersLastKnownInformation` is to be deleted (register §D), and no decision says what reads a defender as it was',

    /** The legacy last-known information only its type says is the struct. */
    TypeHeld = 'no decision says how card code reads what replaces this struct (the exploit cost\'s units, register §C; a watcher\'s entry, C9)'
}

/**
 * What a read a note is about becomes once D-40 is done, for the note's final-form line: roughly the code (`form`,
 * with code in backticks, and `tested`, the code it tests is there first, where the read has optional chaining), or the
 * decision that is not made yet (`unknown`).
 */
export type FinalForm = { readonly form: string; readonly tested?: string } | { readonly unknown: FinalFormUnknown };

/** A final form in code, and the test it needs first where the read has optional chaining. */
export function codeForm(code: string, tested: string | null = null): FinalForm {
    return tested !== null ? { form: `\`${code}\``, tested } : { form: `\`${code}\`` };
}

/** The clause after a final form that names the test it needs first. */
function testClause(tested: string | undefined): string {
    return tested !== undefined ? `, after a test that \`${tested}\` is there` : '';
}

/** A final form on its own, as the report lists it. */
export function finalFormText(final: FinalForm): string {
    return 'form' in final ? `${final.form}${testClause(final.tested)}` : `not known yet: ${final.unknown}`;
}

/** The members of a card's zone that the views have as their own (C5), by their names on the views. */
const ZONE_MEMBERS_ON_VIEWS: Readonly<Record<string, string>> = { name: 'zoneName', captor: 'captor' };

/**
 * Code as a final form writes it: its optional chaining as member access, `a?.b?.[0]` as `a.b[0]`, since the final form
 * tests it first, and a member of a card's zone as the views have it, `card.zone.captor` as `card.captor`.
 */
export function finalCode(code: string): string {
    return code.replace(/\?\.(?=[[(])/g, '').replace(/\?\./g, '.')
        .replace(/\.zone\.(name|captor)\b/g, (_read: string, member: string) => `.${ZONE_MEMBERS_ON_VIEWS[member]}`);
}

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

/** What every entry has: the read, as the note quotes it, and its final form. */
interface IEntryBase {
    readonly read: string;
    readonly final: FinalForm;
}

interface IKeptGuardEntry extends IEntryBase {
    readonly kind: NoteKind.KeptGuard;

    /** The live uses the check narrows the card for. */
    readonly uses: readonly string[];
}

/** A card-valued member used as a card, for its note. */
interface ICardValuedEntry extends IEntryBase {
    readonly kind: NoteKind.CardValued;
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

interface ILeftReadEntry extends IEntryBase {
    readonly kind: NoteKind.LeftRead;
    readonly why: string;
}

interface IMissingMemberEntry extends IEntryBase {
    readonly kind: NoteKind.MissingMember;
    readonly reason: MissingMemberReason;
}

interface ILegacyLkiEntry extends IEntryBase {
    readonly kind: NoteKind.LegacyLki;
}

interface IInPlayIdEntry extends IEntryBase {
    readonly kind: NoteKind.InPlayId;
}

/**
 * One read left on the live card above a statement or property, for its note. Each quotes the read as the code below
 * has it, with a call of the member it reads as `()`, without its arguments, and gives its final form, which
 * `render.ts` works out for each kind.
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

/**
 * The final-form line of a note on some reads, without `//`: their final forms in the order the note quotes the reads,
 * each once, then for the reads whose final form is not known yet, why. Where every form needs the same test first, the
 * line names it once, after them all. Not type-checked, hence "roughly".
 */
function finalFormLine(entries: readonly IEntryBase[]): string {
    const finals = entries.flatMap(({ final }) => ('form' in final ? [final] : []));
    const tests = new Set(finals.map((final) => final.tested));
    const shared = finals.length > 1 && tests.size === 1 ? [...tests][0] : undefined;
    const forms = [...new Set(finals.map((final) => (shared !== undefined ? final.form : finalFormText(final))))];
    const unknown = new Map<FinalFormUnknown, string[]>();
    for (const { read, final } of entries) {
        if ('unknown' in final) {
            unknown.set(final.unknown, [...(unknown.get(final.unknown) ?? []), read]);
        }
    }
    if (forms.length === 0 && unknown.size === 1) {
        return `${FINAL_FORM_UNKNOWN} ${[...unknown.keys()][0]}.`;
    }
    const unknowns = [...unknown].map(([reason, reads]) => `not known yet for ${list(quoted(reads))}: ${reason}`);
    return forms.length === 0 ? `Final form: ${unknowns.join('; ')}.` : `${FINAL_FORM} ${[`${list(forms)}${testClause(shared)}`, ...unknowns].join('; ')}.`;
}

/**
 * A note's lines: the first after the marker; then the one that says what changes it and where the guide says so,
 * which ends with the guide's section; then the final-form line of its reads ({@link finalFormLine}).
 */
function noteLines(lines: string[], last: string, entries: readonly IEntryBase[]): string[] {
    return [`// ${NOTE_MARKER} ${lines[0]}`, ...lines.slice(1).map((line) => `// ${line}`), `// ${last}`, `// ${finalFormLine(entries)}`];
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
        `(${MIGRATION_GUIDE}, "Checks kept on the live card").`,
        entries
    );
}

/**
 * The note above any other read the codemod leaves on the live card: optional chaining it cannot keep, a rewrite that
 * does not compile, or a method `cardStates` cannot reach. Takes each read with why it stays, and returns the
 * comment's lines, without indentation.
 */
function leftReadNote(entries: ILeftReadEntry[]): string[] {
    const reasons = new Map<string, ILeftReadEntry[]>();
    for (const entry of entries) {
        reasons.set(entry.why, [...(reasons.get(entry.why) ?? []), entry]);
    }
    const subjects = [...reasons].map(([why, same]) => ({ why, same: quoted(same.map((entry) => entry.read)) }));
    const lines = subjects.map(({ why, same }) => `${list(same)} ${same.length > 1 ? 'stay' : 'stays'} on the live card: ${why}.`);
    const plural = subjects.flatMap(({ same }) => same).length > 1;
    return noteLines(lines, `D-40 moves ${plural ? 'them' : 'it'} onto the view before its flip (${MIGRATION_GUIDE}, "Other reads left on the live card").`,
        [...reasons.values()].flat());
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
        notes.push(noteLines(text, `${change.last(plural)} (${MIGRATION_GUIDE}, "Card-valued members used as cards").`, [...lines.values()].flat()));
    }
    return notes;
}

/** The note above members the views do not have, as the ability queries under "Coming next" in the guide, with a line for each reason. */
function missingMemberNote(entries: IMissingMemberEntry[]): string[] {
    const reasons = new Map<MissingMemberReason, IMissingMemberEntry[]>();
    for (const entry of entries) {
        reasons.set(entry.reason, [...(reasons.get(entry.reason) ?? []), entry]);
    }
    const lines = [...reasons].map(([reason, same]) => {
        const subjects = quoted(same.map((entry) => entry.read));
        const plural = subjects.length > 1;
        const why = reason === MissingMemberReason.BeforeOverrides
            ? `${plural ? 'they are the values' : 'it is the value'} before overrides, which the views do not have`
            : `the views do not have ${plural ? 'them' : 'it'}`;
        return `${list(subjects)} ${plural ? 'stay' : 'stays'} on the live card: ${why}.`;
    });
    const plural = quoted(entries.map((entry) => entry.read)).length > 1;
    return noteLines(lines, `D-40 gives ${plural ? 'each' : 'it'} a member or a getter call before its flip (${MIGRATION_GUIDE}, "Other reads left on the live card").`,
        [...reasons.values()].flat());
}

/** The note above reads of the legacy last-known information, which the getter replaces. */
function legacyLkiNote(entries: ILegacyLkiEntry[]): string[] {
    const subjects = quoted(entries.map((entry) => entry.read));
    const plural = subjects.length > 1;
    return noteLines(
        [`${list(subjects)} ${plural ? 'read' : 'reads'} the legacy last-known information, which the getter replaces.`],
        `Phase 4 reads ${plural ? 'them' : 'it'} through the getter instead (${MIGRATION_GUIDE}, "The legacy last-known information").`,
        entries
    );
}

/** The note above in-play ids, with which card code tells copies apart by hand. */
function inPlayIdNote(entries: IInPlayIdEntry[]): string[] {
    const subjects = quoted(entries.map((entry) => entry.read));
    const plural = subjects.length > 1;
    return noteLines(
        [`${list(subjects)} ${plural ? 'stay' : 'stays'} on the live card: ${plural ? 'they tell' : 'it tells'} copies apart by hand, and the views have no in-play id.`],
        `D-40's flip compares references instead (${MIGRATION_GUIDE}, "In-play ids compared by hand").`,
        entries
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
 * own line saying what changes it, then its own final-form line, so notes of two kinds are never merged.
 */
export function notesFor(entries: readonly NoteEntry[]): INote[] {
    return Object.values(NoteKind).flatMap((kind) => notesOfKind(kind, entries));
}

/**
 * The note above the class of a card file the codemod skips because it creates a delayed effect. A selector in it
 * reads its candidate directly, as everywhere else (D-38). D-40 converts its reads of cards by hand as it types each
 * channel (C5, C6), changing nothing, and phase 4 migrates the card by hand, as the note says. A rerun finds the note
 * by its first line, which must not change; its last is the final-form line, the same for every such file, since
 * phase 4 decides each read's moment.
 */
export const DELAYED_EFFECT_NOTE = [
    `// ${NOTE_MARKER} this card creates a delayed effect, which runs in a later action (SC-20), so the`,
    '// codemod skips it and its reads of cards stay on the live card. Phase 4 migrates them by hand',
    `// (${MIGRATION_GUIDE}, "Files the codemod skips").`,
    `// ${FINAL_FORM} each read goes through the getter: \`cardStates.getLastKnownProperties(card)\` for the card as it was when the effect ` +
    'was created, `cardStates.getCurrentProperties(card)` for the card as it is when the effect runs; phase 4 decides which for each read (SC-20).'
];

/**
 * The notes in a file's text without a final-form line right after the line that points to the guide, each by the
 * number of the line that holds its marker. That line starts a note, which goes on to the first `//` line after it
 * that ends with the guide's section. A rerun never adds the line to a note that is there, so this is what finds one
 * written by hand without it.
 */
export function notesWithoutFinalForm(text: string): number[] {
    const lines = text.split(/\r?\n/);
    const missing: number[] = [];
    lines.forEach((line, index) => {
        if (!line.trimStart().startsWith(`// ${NOTE_MARKER}`)) {
            return;
        }
        let pointer = index;
        while (pointer < lines.length && lines[pointer].trimStart().startsWith('//') && !GUIDE_POINTER.test(lines[pointer].trimEnd())) {
            pointer++;
        }
        const ended = pointer < lines.length && GUIDE_POINTER.test(lines[pointer].trimEnd());
        if (!ended || !FINAL_FORM_LINE.test(lines[pointer + 1] ?? '')) {
            missing.push(index + 1);
        }
    });
    return missing;
}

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

// Resolves each difference that affects play between a mock and the official card that replaces it, before
// `fetch-cards` writes anything (fetchCards.ts). For each, a person accepts FFG's value, or keeps the mock's as a patch
// in card-data/patches with the reason FFG is wrong. Values FFG never has (upgrade stats, a leader's other side) and a
// doubled aspect, which it lists once, are offered together first, and kept without a reason. A value the card's type
// needs, which FFG lacks, can only be kept. What is accepted goes in the PR description (mockChanges.ts), and what is
// kept is in the PR's diff.

import type { IMockCard } from '../../card-data/defineCard';
import type { CardPatches, PatchableCardFields } from '../../card-data/patches';
import { aspectPatch } from '../../card-data/patches/duplicateAspects';
import type { INameCorrection } from '../../card-data/patches/nameCorrections';
import type { UpgradeStats } from '../../card-data/patches/upgradeStats';
import type { Aspect } from '../../server/game/core/Constants';
import type { CardDataFile } from './cardDataFile';
import { buildInternalName, formatSetCode } from './cardRecord';
import type { IPlayDifference } from './compareCards';
import { findCardOfMock, findPlayDifferences, PlayField } from './compareCards';
import type { ICardDataPatches, ISourceFile } from './generate';
import { findMissingValues } from './generate';
import { buildMockCard } from './mocks';

/** The patches that reconciling keeps, by the file they go in (patchWriter.ts writes them). */
export interface IPatchAdditions {
    cardCorrections: CardPatches;
    duplicateAspects: CardPatches;
    specialLeaders: CardPatches;
    upgradeStats: Record<string, UpgradeStats>;
    nameCorrections: Record<string, INameCorrection>;
}

export function emptyPatchAdditions(): IPatchAdditions {
    return { cardCorrections: {}, duplicateAspects: {}, specialLeaders: {}, upgradeStats: {}, nameCorrections: {} };
}

export function hasPatchAdditions(additions: IPatchAdditions): boolean {
    return Object.values(additions).some((entries) => Object.keys(entries).length > 0);
}

/** The patches, with the additions. */
export function withPatchAdditions(patches: ICardDataPatches, additions: IPatchAdditions): ICardDataPatches {
    return {
        ...patches,
        fieldPatchSources: {
            ...patches.fieldPatchSources,
            cardCorrections: { ...patches.fieldPatchSources.cardCorrections, ...additions.cardCorrections },
            duplicateAspects: { ...patches.fieldPatchSources.duplicateAspects, ...additions.duplicateAspects },
            specialLeaders: { ...patches.fieldPatchSources.specialLeaders, ...additions.specialLeaders },
        },
        nameCorrections: { ...patches.nameCorrections, ...additions.nameCorrections },
        upgradeStats: { ...patches.upgradeStats, ...additions.upgradeStats },
    };
}

/** Asks a person a question, and gives their answer. */
export type Ask = (question: string) => Promise<string>;

export type Log = (line: string) => void;

/** Reconciling stopped before anything was written: the person quit, or a mock has to be corrected first. */
export class ReconcileStoppedError extends Error {}

const stoppedMessage = 'Stopped: nothing has been written.';

/** Asks until the answer is one of `choices`, and gives it. q quits, throwing ReconcileStoppedError. */
export async function askChoiceAsync(ask: Ask, log: Log, question: string, choices: string[]): Promise<string> {
    for (;;) {
        const answer = (await ask(question)).trim().toLowerCase();
        if (answer === 'q') {
            throw new ReconcileStoppedError(stoppedMessage);
        }
        if (choices.includes(answer)) {
            return answer;
        }
        log(`  Answer ${choices.join(', ')} or q (quit).`);
    }
}

/** A mock FFG has published (fetchRecords.findPublishedMocks), to reconcile with its official card. */
export interface IMockToReplace {
    mock: ISourceFile<IMockCard>;

    /** FFG's internal name for the card, before any name correction: what nameCorrections.ts is keyed by. */
    officialName: string;

    /** Whether FFG's card has the mock's name. If not, it has the mock's printing under another name. */
    byName: boolean;
}

/** The official cards, with these patches, before checking that each has the values its type needs. */
export type BuildOfficialCards = (patches: ICardDataPatches) => CardDataFile[];

/** A way to keep the mock's value of a field: a change to the additions. */
interface IKeepPatch {
    apply: (additions: IPatchAdditions, cardName: string, reason: string) => void;

    /** Whether the person gives a reason: not for a value FFG never has. */
    needsReason: boolean;
}

/** A way to keep the mock's value of a field that makes the official card agree with the mock on it. */
interface IWorkingPatch {
    patch: IKeepPatch;

    /** Whether the official card lacks a value its type needs without it, so the mock's value has to be kept. */
    fillsMissingValue: boolean;
}

/**
 * The values a card's type can need (generate.ts findMissingValues), which FFG can lack. Only these are ever kept for
 * want of a value: keeping another (a mock without Piloting) can also leave a card needing less, but that is a choice.
 */
const neededValueFields: ReadonlySet<PlayField> = new Set([
    PlayField.Arena, PlayField.Cost, PlayField.Power, PlayField.Hp, PlayField.UpgradePower, PlayField.UpgradeHp, PlayField.Traits,
]);

/** A value FFG never has (upgrade stats, a leader's other side) or lists once (a doubled aspect): offered with the others like it. */
interface IValueFfgLacks {
    description: string;
    keep: (additions: IPatchAdditions) => void;
}

/** Adds a field patch to a patch file's additions, joined with one the card has there already. */
function addFieldPatch(patches: CardPatches, cardName: string, fields: PatchableCardFields, reason: string) {
    const existing = patches[cardName];
    patches[cardName] = existing == null
        ? { reason, fields }
        : { reason: existing.reason === reason ? reason : `${existing.reason}; ${reason}`, fields: { ...existing.fields, ...fields } };
}

function fieldPatch(fields: (mock: CardDataFile) => PatchableCardFields, mockCard: CardDataFile): IKeepPatch {
    return { apply: (additions, cardName, reason) => addFieldPatch(additions.cardCorrections, cardName, fields(mockCard), reason), needsReason: true };
}

function upgradeStatsPatch(mockCard: CardDataFile): IKeepPatch {
    return {
        apply: (additions, cardName) => {
            additions.upgradeStats[cardName] = [mockCard.upgradePower ?? 0, mockCard.upgradeHp ?? 0];
        },
        needsReason: false,
    };
}

function doubledAspectPatch(mockCard: CardDataFile): IKeepPatch {
    return {
        apply: (additions, cardName) => {
            additions.duplicateAspects[cardName] = aspectPatch([...mockCard.aspects].sort() as Aspect[]);
        },
        needsReason: false,
    };
}

/** The mock's other side (a leader whose back is a different character), as specialLeaders.ts gives one. */
function backSideFields(mockCard: CardDataFile): PatchableCardFields {
    const fields: PatchableCardFields = {};
    if (mockCard.backSideTitle != null) {
        fields.backSideTitle = mockCard.backSideTitle;
    }
    if (mockCard.backSideSubtitle != null) {
        fields.backSideSubtitle = mockCard.backSideSubtitle;
    }
    if (mockCard.backSideAspects != null) {
        fields.backSideAspects = [...mockCard.backSideAspects].sort();
    }
    if (mockCard.backSideTraits != null) {
        fields.backSideTraits = [...mockCard.backSideTraits].sort();
    }
    return fields;
}

/**
 * Keeps (some of) the mock's other side in specialLeaders.ts. FFG never describes it, so no reason is asked: the
 * patch says what the other side is.
 */
function backSidePatch(mockCard: CardDataFile, fields: PatchableCardFields): IKeepPatch {
    const name = mockCard.backSideTitle == null ? 'another character' : [mockCard.backSideTitle, mockCard.backSideSubtitle].filter(Boolean).join(' | ');
    const reason = `its other side is ${name}, which the official data does not describe`;
    return { apply: (additions, cardName) => addFieldPatch(additions.specialLeaders, cardName, fields, reason), needsReason: false };
}

/** Whether the mock's aspects are the official card's with one or more doubled, which FFG lists once. */
function isDoubledAspect(mockAspects: string[], officialAspects: string[]): boolean {
    const mockSet = new Set(mockAspects);
    const officialSet = new Set(officialAspects);
    return mockSet.size < mockAspects.length && officialSet.size === officialAspects.length &&
      mockSet.size === officialSet.size && [...mockSet].every((aspect) => officialSet.has(aspect));
}

/** The values FFG lacks that the mock has. */
function findValuesFfgLacks(mockCard: CardDataFile, official: CardDataFile): IValueFfgLacks[] {
    const lacks: IValueFfgLacks[] = [];
    const name = official.internalName;

    if (official.upgradePower == null && official.upgradeHp == null && (mockCard.upgradePower != null || mockCard.upgradeHp != null)) {
        const patch = upgradeStatsPatch(mockCard);
        lacks.push({
            description: `${name}: upgrade stats +${mockCard.upgradePower ?? 0}/+${mockCard.upgradeHp ?? 0}`,
            keep: (additions) => patch.apply(additions, name, ''),
        });
    }

    if (isDoubledAspect(mockCard.aspects, official.aspects)) {
        const patch = doubledAspectPatch(mockCard);
        lacks.push({
            description: `${name}: aspects ${[...mockCard.aspects].sort().join(', ')}`,
            keep: (additions) => patch.apply(additions, name, ''),
        });
    }

    const backSide = backSideFields(mockCard);
    const officialHasBackSide = official.backSideTitle != null || official.backSideAspects != null || official.backSideTraits != null;
    if (!officialHasBackSide && Object.keys(backSide).length > 0) {
        const patch = backSidePatch(mockCard, backSide);
        const parts = [
            mockCard.backSideTitle == null ? null : buildInternalName(mockCard.backSideTitle, mockCard.backSideSubtitle),
            backSide.backSideAspects == null ? null : `aspects ${backSide.backSideAspects.join(', ')}`,
            backSide.backSideTraits == null ? null : `traits ${backSide.backSideTraits.join(', ')}`,
        ];
        lacks.push({
            description: `${name}: other side ${parts.filter((part) => part != null).join('; ')}`,
            keep: (additions) => patch.apply(additions, name, ''),
        });
    }

    return lacks;
}

/** The ways to keep the mock's value of a field, tried in order: none if a patch cannot change that field. */
function keepPatches(field: PlayField, mock: IMockToReplace, mockCard: CardDataFile, official: CardDataFile): IKeepPatch[] {
    switch (field) {
        case PlayField.Name:
            return [{
                apply: (additions, _cardName, reason) => {
                    additions.nameCorrections[mock.officialName] = { reason, title: mock.mock.value.title };
                },
                needsReason: true,
            }];
        case PlayField.Type:
            return [];
        case PlayField.Arena:
            return [fieldPatch((card) => ({ arena: card.arena }), mockCard)];
        case PlayField.Unique:
            return [fieldPatch((card) => ({ unique: card.unique }), mockCard)];
        case PlayField.Cost:
            return [fieldPatch((card) => ({ cost: card.cost }), mockCard)];
        case PlayField.Power:
            return [fieldPatch((card) => ({ power: card.power }), mockCard)];
        case PlayField.Hp:
            return [fieldPatch((card) => ({ hp: card.hp }), mockCard)];
        case PlayField.UpgradePower:
        case PlayField.UpgradeHp:
            return [upgradeStatsPatch(mockCard)];
        case PlayField.Aspects:
            return isDoubledAspect(mockCard.aspects, official.aspects)
                ? [doubledAspectPatch(mockCard)]
                : [fieldPatch((card) => ({ aspects: [...card.aspects].sort() }), mockCard)];
        case PlayField.Traits:
            return [fieldPatch((card) => ({ traits: [...card.traits].sort() }), mockCard)];
        case PlayField.Keywords: {
            // FFG's keyword list may lack one its text has; failing that, the value is in the text, so the mock's
            // text is kept, if its author wrote one
            const keywords = fieldPatch((card) => ({ keywords: [...(card.keywords ?? [])].sort() }), mockCard);
            const { text, deployBox, pilotText } = mock.mock.value;
            if (text == null && deployBox == null && pilotText == null) {
                return [keywords];
            }
            const withText = fieldPatch((card) => ({
                keywords: [...(card.keywords ?? [])].sort(),
                ...(text == null ? {} : { text: card.text }),
                ...(deployBox == null ? {} : { deployBox: card.deployBox }),
                ...(pilotText == null ? {} : { pilotText: card.pilotText }),
            }), mockCard);
            return [keywords, withText];
        }
        case PlayField.BackSideName:
            return [backSidePatch(mockCard, { backSideTitle: mockCard.backSideTitle ?? null, backSideSubtitle: mockCard.backSideSubtitle ?? null })];
        case PlayField.BackSideAspects:
            return [backSidePatch(mockCard, { backSideAspects: mockCard.backSideAspects == null ? null : [...mockCard.backSideAspects].sort() })];
        case PlayField.BackSideTraits:
            return [backSidePatch(mockCard, { backSideTraits: mockCard.backSideTraits == null ? null : [...mockCard.backSideTraits].sort() })];
        default:
            throw new Error(`no patch for ${field}`);
    }
}

/** A table, its columns padded to line up. */
export function formatTable(rows: string[][], indent = '  '): string[] {
    const widths = rows[0].map((_, column) => Math.max(...rows.map((row) => row[column].length)));
    return rows.map((row) => indent + row.map((cell, column) => (column === row.length - 1 ? cell : cell.padEnd(widths[column] + 3))).join('')
        .trimEnd());
}

/** How a mock is named in messages: `Osha, Reluctant Detective (SKY_257)`. */
function describeMock(mock: IMockCard): string {
    return `${mock.title}${mock.subtitle ? `, ${mock.subtitle}` : ''} (${formatSetCode(mock.printing)})`;
}

/** The lines showing each difference between the mocks and their official cards, as reconciling asks about them. */
export function describeDifferences(mocks: IMockToReplace[], officialCards: CardDataFile[]): string[] {
    const lines: string[] = [];
    for (const mock of mocks) {
        const mockCard = buildMockCard(mock.mock.value);
        const official = findCardOfMock(mockCard, officialCards)?.card;
        if (official == null) {
            continue;
        }
        const differences = findPlayDifferences(mockCard, official);
        if (differences.length > 0) {
            lines.push(`${describeMock(mock.mock.value)}, ${mock.mock.path}`, ...differenceTable(differences));
        }
    }
    return lines;
}

function differenceTable(differences: IPlayDifference[]): string[] {
    return formatTable([['', 'mock', 'FFG'], ...differences.map((difference) => [difference.field, difference.mock, difference.official])]);
}

/** Reconciles the mocks with their official cards, asking a person about each difference. */
class Reconciler {
    private readonly additions = emptyPatchAdditions();
    private cards: CardDataFile[] | null = null;

    public constructor(
        private readonly patches: ICardDataPatches,
        private readonly buildOfficialCards: BuildOfficialCards,
        private readonly ask: Ask,
        private readonly log: Log
    ) {}

    private officialCardOf(mock: IMockToReplace, additions: IPatchAdditions = this.additions): CardDataFile {
        let cards: CardDataFile[];
        if (additions === this.additions) {
            this.cards ??= this.buildOfficialCards(withPatchAdditions(this.patches, this.additions));
            cards = this.cards;
        } else {
            cards = this.buildOfficialCards(withPatchAdditions(this.patches, additions));
        }

        const match = findCardOfMock(buildMockCard(mock.mock.value), cards);
        if (match == null) {
            throw new Error(`${mock.mock.path} matches no official card once patched. This is a bug in fetch-cards: nothing has been written`);
        }
        return match.card;
    }

    private changeAdditions(change: (additions: IPatchAdditions) => void) {
        change(this.additions);
        this.cards = null;
    }

    private askChoiceAsync(question: string, choices: string[]): Promise<string> {
        return askChoiceAsync(this.ask, this.log, question, choices);
    }

    private async askReasonAsync(): Promise<string> {
        for (;;) {
            const reason = (await this.ask('    Reason for the patch (why FFG is wrong): ')).trim();
            if (reason === 'q') {
                throw new ReconcileStoppedError(stoppedMessage);
            }
            if (reason !== '') {
                return reason;
            }
        }
    }

    /** The first way to keep the mock's value that makes the official card agree with it on the field, if any. */
    private findWorkingPatch(mock: IMockToReplace, field: PlayField): IWorkingPatch | null {
        const mockCard = buildMockCard(mock.mock.value);
        const official = this.officialCardOf(mock);
        const missingCount = findMissingValues(official).length;

        for (const patch of keepPatches(field, mock, mockCard, official)) {
            const trial = structuredClone(this.additions);
            patch.apply(trial, official.internalName, 'trial');

            let patched: CardDataFile;
            try {
                patched = this.officialCardOf(mock, trial);
            } catch {
                continue; // the patch clashes with another, or leaves the card without its mock
            }
            if (!findPlayDifferences(mockCard, patched).some((difference) => difference.field === field)) {
                return { patch, fillsMissingValue: neededValueFields.has(field) && findMissingValues(patched).length < missingCount };
            }
        }
        return null;
    }

    private async resolveDifferenceAsync(mock: IMockToReplace, difference: IPlayDifference) {
        const { field } = difference;
        const working = this.findWorkingPatch(mock, field);
        if (working == null) {
            this.log(`    No patch fetch-cards can write gives the card the mock's ${field}, so it can only accept FFG's. If FFG has it wrong, quit and ask a maintainer.`);
            await this.askChoiceAsync(`  ${field}: accept FFG's ${difference.official}? (a = accept, q = quit) `, ['a']);
            return;
        }

        if (working.fillsMissingValue) {
            this.log(`    Without the mock's ${field}, the card lacks a value its type needs, so it can only keep the mock's.`);
            await this.askChoiceAsync(`  ${field}: keep the mock's ${difference.mock} as a patch? (k = keep, q = quit) `, ['k']);
        } else if (await this.askChoiceAsync(`  ${field}: accept FFG's ${difference.official}, or keep the mock's ${difference.mock} as a patch? (a/k) `, ['a', 'k']) === 'a') {
            return;
        }

        const reason = working.patch.needsReason ? await this.askReasonAsync() : '';
        const cardName = this.officialCardOf(mock).internalName;
        this.changeAdditions((additions) => working.patch.apply(additions, cardName, reason));
    }

    /** The difference in a field between the mock and its official card, with the patches so far, if there is one. */
    private differenceIn(mock: IMockToReplace, field: PlayField): IPlayDifference | undefined {
        return findPlayDifferences(buildMockCard(mock.mock.value), this.officialCardOf(mock)).find((difference) => difference.field === field);
    }

    public async resolveAsync(mocks: IMockToReplace[]): Promise<IPatchAdditions> {
        this.log('\nThese mocks are official cards now. Resolve each difference between a mock and its official card: accept FFG\'s value, or keep the mock\'s as a patch. Answer q at any question to quit: nothing is written before the end.');

        // A mock matched by its printing has another name: first, whether it is that card, and which name to keep,
        // since the patches for the card's other fields are keyed by its name.
        for (const mock of mocks.filter((candidate) => !candidate.byName)) {
            const official = this.officialCardOf(mock);
            this.log(`\n${describeMock(mock.mock.value)}, ${mock.mock.path}, has the printing of FFG's ${official.internalName}, which has another name.`);
            if (await this.askChoiceAsync('  Is the mock that card? (y/n) ', ['y', 'n']) === 'n') {
                throw new ReconcileStoppedError(`Correct the printing in ${mock.mock.path}, then fetch again. Nothing has been written.`);
            }

            const nameDifference = this.differenceIn(mock, PlayField.Name);
            if (nameDifference != null) {
                await this.resolveDifferenceAsync(mock, nameDifference);
            }
        }

        // Values FFG never has, offered together
        const lacks = mocks.flatMap((mock) => findValuesFfgLacks(buildMockCard(mock.mock.value), this.officialCardOf(mock)));
        if (lacks.length > 0) {
            this.log('\nFFG has no upgrade stats, does not describe a leader\'s other side, and lists a doubled aspect once. The mocks have these:');
            for (const lack of lacks) {
                this.log(`  ${lack.description}`);
            }
            if (await this.askChoiceAsync('Keep all of them as patches? (y = keep them all, n = ask about each) ', ['y', 'n']) === 'y') {
                this.changeAdditions((additions) => lacks.forEach((lack) => lack.keep(additions)));
            }
        }

        // Every other difference, mock by mock (a name is settled above)
        for (const mock of mocks) {
            const differences = findPlayDifferences(buildMockCard(mock.mock.value), this.officialCardOf(mock))
                .filter((difference) => mock.byName || difference.field !== PlayField.Name);
            if (differences.length === 0) {
                continue;
            }

            this.log(`\n${describeMock(mock.mock.value)}, ${mock.mock.path}`);
            this.log(differenceTable(differences).join('\n'));

            for (const { field } of differences) {
                // an earlier answer may have settled it: upgrade stats give an upgrade its power and HP
                const difference = this.differenceIn(mock, field);
                if (difference != null) {
                    await this.resolveDifferenceAsync(mock, difference);
                }
            }
        }

        // Accepting FFG's value can leave a card without one its type needs, where the mock lacks it too (Piloting,
        // without upgrade stats): the mock has to give it, so the next fetch asks about it.
        const incomplete = mocks.flatMap((mock) => findMissingValues(this.officialCardOf(mock), mock.mock.path));
        if (incomplete.length > 0) {
            throw new ReconcileStoppedError(`With these answers, the official cards lack values their types need:\n  ${incomplete.join('\n  ')}\nThen fetch again, to be asked about each. Nothing has been written.`);
        }

        return this.additions;
    }
}

/**
 * Asks a person about each difference between the mocks and their official cards, and gives the patches that keep
 * the mock's values they chose. Throws ReconcileStoppedError if they quit or a mock has to be corrected first.
 */
export function resolveMockDifferencesAsync(
    mocks: IMockToReplace[],
    patches: ICardDataPatches,
    buildOfficialCards: BuildOfficialCards,
    ask: Ask,
    log: Log
): Promise<IPatchAdditions> {
    return new Reconciler(patches, buildOfficialCards, ask, log).resolveAsync(mocks);
}

/** Whether reconciling these mocks asks anything: a mock matched by its printing, or a difference. */
export function needsAnswers(mocks: IMockToReplace[], officialCards: CardDataFile[]): boolean {
    return mocks.some((mock) => {
        if (!mock.byName) {
            return true;
        }
        const official = findCardOfMock(buildMockCard(mock.mock.value), officialCards)?.card;
        return official == null || findPlayDifferences(buildMockCard(mock.mock.value), official).length > 0;
    });
}

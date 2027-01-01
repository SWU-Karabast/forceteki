// What `fetch-cards` does with FFG's response, short of reading and writing files (fetchCards.ts): the records to
// commit, and how they differ from the committed ones.

import type { IOfficialCard, IPrinting, SetCode, TraitName, TraitNameTranslations, TranslatedNames } from '../../card-data/defineCard';
import { translatedLanguages } from '../../card-data/defineCard';
import { nameCorrections } from '../../card-data/patches';
import { SwuSetId } from '../../server/utils/deck/SwuSetData';
import type { CardDataFile } from './cardDataFile';
import { buildInternalName, compareSetCodes, formatSetCode, officialInternalName, valuesMatch } from './cardRecord';
import { isTraitName } from './fieldRules';
import type { ICardDataSources, IGeneratedCardData } from './generate';
import type { LocalizedTitles } from './mapCard';
import { isCardUIDGiven, mapCard } from './mapCard';
import { mockInternalName } from './mocks';
import type { IApiCard, IApiPrinting, IOfficialResponse } from './officialApi';
import { officialCardPath, setsFileName, setsOf, traitNamesFileName } from './officialFiles';
import type { IOfficialFilesPlan } from './officialFolder';

/** Fields whose change is shown only by name: their values are long. */
const longFields = new Set<string>(['text', 'deployBox', 'epicAction', 'pilotText']);

export interface IFetchReport {
    notes: string[];

    /** Records FFG lists without a cardUID yet, left out. */
    incomplete: string[];

    /** Records FFG has published whose card is still mocked. */
    stillMocked: string[];

    /** Committed records FFG no longer lists, kept. */
    missing: string[];

    /** Committed records FFG no longer lists, removed because FFG lists their printings under another record now. */
    replaced: string[];

    /** Committed records FFG no longer lists, removed because `--retire` names them. */
    retired: string[];
}

export function emptyFetchReport(): IFetchReport {
    return { notes: [], incomplete: [], stillMocked: [], missing: [], replaced: [], retired: [] };
}

/**
 * Keeps the printings in a set the server knows (SwuSetId): the listing could also return promo printings, and the
 * newest printing is the card's setId, which picks its image. A set left out is noted, so a new one is not missed.
 */
export function filterKnownSets(printings: IApiPrinting[], report: IFetchReport): IApiPrinting[] {
    const knownSets = new Set<string>(Object.values(SwuSetId));
    const skippedCounts = new Map<string, number>();

    const kept = printings.filter((printing) => {
        if (knownSets.has(printing.set.code.toLowerCase())) {
            return true;
        }
        skippedCounts.set(printing.set.code, (skippedCounts.get(printing.set.code) ?? 0) + 1);
        return false;
    });

    for (const [setCode, count] of skippedCounts) {
        report.notes.push(`${count} printing(s) in set ${setCode} skipped: it is not in SwuSetId. To include it, add it in server/utils/deck/SwuSetData.ts and fetch again`);
    }

    return kept;
}

/**
 * Stops the run if the response has no printing in a set the committed records have printings in: FFG does not
 * withdraw a set, so the response is incomplete, and the cards would lose those printings. The records `retire` names
 * are left out, so retiring every record of a set FFG has dropped for good lets the set go.
 */
export function checkCommittedSetsInResponse(current: ICardDataSources, printings: IApiPrinting[], retire: ReadonlySet<string> = new Set()): void {
    const responseSets = new Set<string>(printings.map((printing) => printing.set.code));
    const kept = current.officialCards.map(({ value }) => value).filter((record) => !retire.has(record.id));
    const gone = setsOf(kept).filter((code) => !responseSets.has(code));
    if (gone.length > 0) {
        throw new Error(`FFG's response has no printing in ${gone.join(', ')}, which committed records have printings in: it is probably incomplete, so nothing has been written. Try again later, or, if FFG has dropped those cards for good, name their records with --retire`);
    }
}

/**
 * Maps each card record with its printings, oldest set first, and its titles in the other languages. A record FFG has
 * not given a cardUID yet is left out, and listed: FFG lists a card it is still entering, such as a preview leader,
 * before it has one.
 */
export function mapRecords(printings: IApiPrinting[], localizedTitles: LocalizedTitles, report: IFetchReport): IOfficialCard[] {
    const records = new Map<string, { card: IApiCard; printings: IPrinting[] }>();

    for (const printing of printings) {
        const record = records.get(printing.card.id) ?? { card: printing.card, printings: [] };
        records.set(printing.card.id, record);

        if (!record.printings.some((existing) => existing.set === printing.set.code && existing.number === printing.cardNumber)) {
            record.printings.push({ set: printing.set.code as SetCode, number: printing.cardNumber });
        }
    }

    const mapped: IOfficialCard[] = [];
    for (const { card, printings: recordPrintings } of records.values()) {
        recordPrintings.sort(compareSetCodes);
        if (isCardUIDGiven(card.cardUID)) {
            mapped.push(mapCard(card, recordPrintings, localizedTitles));
        } else {
            report.incomplete.push(`${buildInternalName(card.title, card.subtitle)} (${recordPrintings.map(formatSetCode).join(', ')})`);
        }
    }

    const idCounts = new Map<string, number>();
    for (const record of mapped) {
        idCounts.set(record.id, (idCounts.get(record.id) ?? 0) + 1);
    }
    const sharedIds = [...idCounts].filter(([, count]) => count > 1).map(([id]) => id);
    if (sharedIds.length > 0) {
        throw new Error(`Several card records have the same cardUID: ${sharedIds.join(', ')}`);
    }

    return mapped;
}

/**
 * Maps FFG's trait names to what official/traitNames.ts holds: each trait's names in the languages where they differ
 * from its English name, by the trait as the card data names it (its English name, in lower case), in alphabetical
 * order. A trait the engine does not know is left out, and noted: the Trait enum may need it.
 */
export function mapTraitNames(traitNames: IOfficialResponse['traitNames'], report: IFetchReport): TraitNameTranslations {
    const mapped = new Map<TraitName, TranslatedNames>();

    for (const [slug, englishName] of Object.entries(traitNames.en)) {
        const trait = englishName.toLowerCase();
        if (!isTraitName(trait)) {
            report.notes.push(`FFG lists the trait ${englishName}, which the Trait enum (server/game/core/Constants.ts) does not have, so its names in other languages are left out`);
            continue;
        }

        const translated: TranslatedNames = {};
        for (const language of translatedLanguages) {
            const name = traitNames[language]?.[slug];
            if (name != null && name !== '' && name !== englishName) {
                translated[language] = name;
            }
        }
        if (Object.keys(translated).length > 0) {
            mapped.set(trait as TraitName, translated);
        }
    }

    return Object.fromEntries([...mapped].sort(([a], [b]) => (a < b ? -1 : 1)));
}

// ############################# The new records #############################

/** The internal names a record can have: as FFG spells its title, and as corrected. */
export function internalNamesOf(record: IOfficialCard): string[] {
    const official = officialInternalName(record);
    const correction = nameCorrections[official];
    return correction == null ? [official] : [official, buildInternalName(correction.title, record.subtitle)];
}

/**
 * The records to commit: FFG's, except that one whose card is still mocked stays as committed (or absent). A committed
 * one FFG no longer lists is kept, unless FFG now lists every one of its printings under another record (it has been
 * replaced) or `retire` has its id.
 */
export function chooseRecords(fetched: IOfficialCard[], current: ICardDataSources, report: IFetchReport, retire: ReadonlySet<string> = new Set()): IOfficialCard[] {
    const mockNames = new Set(current.mocks.map((mock) => mockInternalName(mock.value)));
    const mockPrintings = new Set(current.mocks.map((mock) => formatSetCode(mock.value.printing)));
    const currentById = new Map(current.officialCards.map((record) => [record.value.id, record.value]));
    const fetchedIds = new Set(fetched.map((record) => record.id));

    const chosen: IOfficialCard[] = [];
    const listedPrintings = new Map<string, string>();
    for (const record of fetched) {
        const isMocked = internalNamesOf(record).some((name) => mockNames.has(name)) ||
          record.printings.some((printing) => mockPrintings.has(formatSetCode(printing)));

        if (!isMocked) {
            chosen.push(record);
            for (const printing of record.printings) {
                listedPrintings.set(formatSetCode(printing), record.id);
            }
            continue;
        }

        const committed = currentById.get(record.id);
        if (committed != null) {
            chosen.push(committed);
        }
        report.stillMocked.push(`${officialInternalName(record)} (${record.printings.map(formatSetCode).join(', ')})`);
    }

    const unknownRetirements = new Set(retire);
    for (const { path, value } of current.officialCards) {
        if (fetchedIds.has(value.id)) {
            continue;
        }
        const description = `${path} (${officialInternalName(value)}, ${value.id})`;
        unknownRetirements.delete(value.id);

        const replacements = new Set(value.printings.map((printing) => listedPrintings.get(formatSetCode(printing))));
        if (retire.has(value.id)) {
            report.retired.push(description);
        } else if (!replacements.has(undefined)) {
            report.replaced.push(`${description}: FFG lists its printings under ${[...replacements].join(', ')} now`);
        } else {
            chosen.push(value);
            report.missing.push(description);
        }
    }

    if (unknownRetirements.size > 0) {
        throw new Error(`--retire names ${[...unknownRetirements].join(', ')}, but only a committed record FFG no longer lists can be retired`);
    }

    return chosen;
}

/** What changes in the sets (card-data/official/sets.ts), which are those the records to commit have printings in. */
export function compareSets(before: SetCode[], after: SetCode[]): string[] {
    return [
        ...after.filter((code) => !before.includes(code)).map((code) => `${code}: new set`),
        ...before.filter((code) => !after.includes(code)).map((code) => `${code}: left out, as no record to commit has a printing in it`),
    ];
}

/** What changes in the trait names (card-data/official/traitNames.ts). */
export function compareTraitNames(before: TraitNameTranslations, after: TraitNameTranslations): string[] {
    const traits = [...new Set([...Object.keys(before), ...Object.keys(after)])] as TraitName[];
    return traits
        .filter((trait) => JSON.stringify(before[trait] ?? null) !== JSON.stringify(after[trait] ?? null))
        .map((trait) => `${trait}: ${JSON.stringify(before[trait] ?? null)} -> ${JSON.stringify(after[trait] ?? null)}`);
}

/**
 * What `fetch-cards` writes: these records, the sets they have printings in (so a set comes in with its first record),
 * and these trait names.
 */
export function asSources(records: IOfficialCard[], traitNames: TraitNameTranslations, current: ICardDataSources): ICardDataSources {
    return {
        officialCards: records.map((record) => ({ path: `card-data/official/${officialCardPath(record)}`, value: record })),
        sets: setsOf(records),
        traitNames,
        mocks: current.mocks,
        mockReprints: current.mockReprints,
    };
}

// ############################# Comparing #############################

function changedFields(before: object, after: object): string[] {
    const fields = new Set([...Object.keys(before), ...Object.keys(after)]);
    return [...fields].filter((field) => !valuesMatch(field, before[field as keyof typeof before], after[field as keyof typeof after]));
}

function describeChange(field: string, before: unknown, after: unknown) {
    return longFields.has(field) ? field : `${field} ${JSON.stringify(before ?? null)} -> ${JSON.stringify(after ?? null)}`;
}

/** What changes in the generated card data, card by card. */
export function compareCardData(before: IGeneratedCardData, after: IGeneratedCardData) {
    const beforeByName = new Map(before.cards.map((card) => [card.internalName, card]));
    const afterByName = new Map(after.cards.map((card) => [card.internalName, card]));
    const changes: string[] = [];
    const changedNames = new Set<string>();

    for (const [name, card] of afterByName) {
        const previous = beforeByName.get(name);
        if (previous == null) {
            changes.push(`${name}: new`);
            changedNames.add(name);
            continue;
        }
        const fields = changedFields(previous, card);
        if (fields.length > 0) {
            changes.push(`${name}: ${fields.map((field) => describeChange(field, previous[field as keyof CardDataFile], card[field as keyof CardDataFile])).join('; ')}`);
            changedNames.add(name);
        }
    }
    for (const name of beforeByName.keys()) {
        if (!afterByName.has(name)) {
            changes.push(`${name}: gone`);
            changedNames.add(name);
        }
    }

    return { changes, changedNames };
}

/** The records that change without changing the card data: a patch or the mapping covers the change. */
export function compareRecords(before: ICardDataSources, after: ICardDataSources, changedCards: Set<string>): string[] {
    const beforeById = new Map(before.officialCards.map((record) => [record.value.id, record.value]));
    const covered: string[] = [];

    for (const { value: record } of after.officialCards) {
        if (internalNamesOf(record).some((name) => changedCards.has(name))) {
            continue;
        }

        const previous = beforeById.get(record.id);
        if (previous == null) {
            // FFG keeps another record for a card the card data already has (a reprint, mostly)
            covered.push(`${officialInternalName(record)} (${record.id}): new record, with ${record.printings.map(formatSetCode).join(', ')}`);
            continue;
        }
        const fields = changedFields(previous, record);
        if (fields.length > 0) {
            covered.push(`${officialInternalName(record)} (${record.id}): ${fields.map((field) => describeChange(field, previous[field as keyof IOfficialCard], record[field as keyof IOfficialCard])).join('; ')}`);
        }
    }

    return covered;
}

/**
 * The files a plan rewrites although their records have not changed, so no other part of the report mentions them:
 * the way card-data/official is written has changed. With this, every file written appears in the report.
 */
export function findUnchangedRecordFiles(plan: IOfficialFilesPlan, before: ICardDataSources, after: ICardDataSources): string[] {
    const beforeById = new Map(before.officialCards.map(({ value }) => [value.id, value]));
    const afterByPath = new Map(after.officialCards.map(({ value }) => [officialCardPath(value), value]));
    const setsUnchanged = JSON.stringify(before.sets) === JSON.stringify(after.sets);
    const traitNamesUnchanged = compareTraitNames(before.traitNames, after.traitNames).length === 0;

    return [...plan.write.keys()].filter((file) => {
        if (file === setsFileName) {
            return setsUnchanged;
        }
        if (file === traitNamesFileName) {
            return traitNamesUnchanged;
        }
        const record = afterByPath.get(file);
        const previous = record == null ? null : beforeById.get(record.id);
        return record != null && previous != null && changedFields(previous, record).length === 0;
    });
}

// What `fetch-cards` does with FFG's response, short of reading and writing files (fetchCards.ts): the records to
// commit, and how they differ from the committed ones.

import type { IOfficialCard, IOfficialSet, IPrinting, SetCode } from '../../card-data/defineCard';
import { nameCorrections } from '../../card-data/patches';
import { SwuSetId } from '../../server/utils/deck/SwuSetData';
import type { CardDataFile } from './cardDataFile';
import { buildInternalName, buildSetRanker, compareSetCodes, formatSetCode, officialInternalName, valuesMatch } from './cardRecord';
import type { ICardDataSources, IGeneratedCardData } from './generate';
import { mapCard } from './mapCard';
import { mockInternalName } from './mocks';
import type { IApiCard, IApiPrinting } from './officialApi';
import { officialCardPath, setsFileName } from './officialFiles';
import type { IOfficialFilesPlan } from './officialFolder';

/** Fields whose change is shown only by name: their values are long. */
const longFields = new Set<string>(['text', 'deployBox', 'epicAction', 'pilotText']);

export interface IFetchReport {
    notes: string[];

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
    return { notes: [], stillMocked: [], missing: [], replaced: [], retired: [] };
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

/** The sets of the printings, in release order. */
export function collectSets(printings: IApiPrinting[]): IOfficialSet[] {
    const sets = new Map<string, IOfficialSet>();
    for (const printing of printings) {
        sets.set(printing.set.code, { code: printing.set.code as SetCode, releaseDate: printing.set.releaseDate ?? null });
    }

    const rankOf = buildSetRanker([...sets.values()]);
    return [...sets.values()].sort((a, b) => rankOf(a.code) - rankOf(b.code));
}

/** Maps each card record with its printings, oldest set first. */
export function mapRecords(printings: IApiPrinting[], sets: IOfficialSet[]): IOfficialCard[] {
    const byOrder = compareSetCodes(buildSetRanker(sets));
    const records = new Map<string, { card: IApiCard; printings: IPrinting[] }>();

    for (const printing of printings) {
        const record = records.get(printing.card.id) ?? { card: printing.card, printings: [] };
        records.set(printing.card.id, record);

        if (!record.printings.some((existing) => existing.set === printing.set.code && existing.number === printing.cardNumber)) {
            record.printings.push({ set: printing.set.code as SetCode, number: printing.cardNumber });
        }
    }

    const mapped = [...records.values()].map(({ card, printings: recordPrintings }) => mapCard(card, recordPrintings.sort(byOrder)));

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

/**
 * What changes in the sets (card-data/official/sets.ts). Throws if a committed set is gone: FFG does not withdraw a set,
 * so the response is incomplete, and the cards would lose those printings.
 */
export function compareSets(before: IOfficialSet[], after: IOfficialSet[]): string[] {
    const afterByCode = new Map(after.map((set) => [set.code, set]));
    const gone = before.filter((set) => !afterByCode.has(set.code)).map((set) => set.code);
    if (gone.length > 0) {
        throw new Error(`FFG's response has no printing in ${gone.join(', ')}, which card-data/official/${setsFileName} lists: it is probably incomplete, so nothing has been written. Try again later`);
    }

    const beforeByCode = new Map(before.map((set) => [set.code, set]));
    const describeDate = (date: string | null) => date ?? 'not dated yet';
    return after.flatMap((set) => {
        const previous = beforeByCode.get(set.code);
        if (previous == null) {
            return [`${set.code}: new set, released ${describeDate(set.releaseDate)}`];
        }
        return previous.releaseDate === set.releaseDate ? [] : [`${set.code}: release date ${describeDate(previous.releaseDate)} -> ${describeDate(set.releaseDate)}`];
    });
}

export function asSources(records: IOfficialCard[], sets: IOfficialSet[], current: ICardDataSources): ICardDataSources {
    return {
        officialCards: records.map((record) => ({ path: `card-data/official/${officialCardPath(record)}`, value: record })),
        sets,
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

    return [...plan.write.keys()].filter((file) => {
        if (file === setsFileName) {
            return setsUnchanged;
        }
        const record = afterByPath.get(file);
        const previous = record == null ? null : beforeById.get(record.id);
        return record != null && previous != null && changedFields(previous, record).length === 0;
    });
}

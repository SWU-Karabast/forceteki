/* eslint no-console:0 */
// `npm run get-cards`: downloads the card pool from the official card database API and writes it to test/json/ in
// the form the engine reads (ICardDataJson, one file per card, plus the index files).
//
// ############################################################################
// #################                 IMPORTANT              ###################
// ############################################################################
// The CI card data cache key and local dev validation are based on a hash of card-data-version.txt,
// scripts/mockdata.js and every file in scripts/cardData/ (see scripts/cardDataHash.js). Changes to any of these
// files will automatically bust the cache. You can also manually update card-data-version.txt to force a cache
// bust if needed.
//
// Steps:
//   1. Download every printing typed Original or Reprint (variants are other art for the same card, and are skipped).
//   2. Group the printings into cards by internal name (title + subtitle), which identifies a card across all of its
//      printings, even where the API keeps a reprint as a separate card record. A card's id is the record of its
//      earliest printing; every printing adds its set code. Records that share an internal name must agree on every
//      game-relevant field, or the run fails.
//   3. Apply the corrections in scripts/cardData/patches/, add the tokens and the mock cards (scripts/mockdata.js),
//      validate, and write the files.
//   4. Report each patch the official data no longer needs.

import fs from 'fs/promises';
import path from 'path';
import type { ISetCode } from '../../server/utils/cardData/CardDataInterfaces';
import type { CardDataFile, CardMapFileEntry } from './cardDataFile';
import { renderAbilityText } from './abilityText';
import type { IApiCard, IApiPrinting, IApiRelation } from './officialApi';
import { fetchPrintingsAsync, PrintingType } from './officialApi';
import type { ICardPatch, PatchableCardFields } from './patches';
import { fieldPatchSources, nameCorrections, tokens, upgradeStats } from './patches';
import { addMockCards } from '../mockdata';
import { computeCardDataHash } from '../cardDataHash';

const pathToJSON = path.join(__dirname, '../../test/json/');

/** A card record mapped to the engine's card data, before its printings give it set codes. */
type MappedCard = Omit<CardDataFile, 'setId' | 'setCodes'>;

/** The fields two card records with the same internal name must agree on. */
const gameplayFields = [
    'title', 'subtitle', 'cost', 'power', 'hp', 'unique', 'aspects', 'traits', 'keywords', 'arena', 'types',
    'text', 'deployBox', 'epicAction', 'pilotText', 'upgradePower', 'upgradeHp',
] as const satisfies readonly (keyof CardDataFile)[];

/** Fields whose values are unordered lists: compared without regard to order. */
const unorderedFields = new Set<string>(['aspects', 'traits', 'keywords', 'types', 'backSideAspects', 'backSideTraits']);

interface IPatchReport {

    /** Patches the official data no longer needs, because it already has the patched value. */
    obsolete: string[];

    /** Patches for a card the official data does not have (a typo, or the card has been renamed). */
    unmatched: string[];

    /** Other things worth a look: mocks and tokens the official data now has. */
    notes: string[];
}

// ############################# Mapping a card record #############################

function buildInternalName(title: string, subtitle: string | null | undefined): string {
    const name = title + (subtitle ? '#' + subtitle : '');

    return name
        .normalize('NFD') // remove accents / diacritics (e.g., 'Chirrut Îmwe' -> 'Chirrut Imwe')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^\w\s#]|_/g, '')
        .replace(/\s/g, '-');
}

function relationNames(relations: IApiRelation[] | null | undefined): string[] {
    return (relations ?? []).map((relation) => relation.name.toLowerCase());
}

/** Straight quotes in titles, so the same title is always spelled the same way (e.g., 'Benthic "Two Tubes"'). */
function normalizeTitle(title: string) {
    return title
        .replace(/“|”/g, '"')
        .replace(/‘|’/g, '\'');
}

/** Maps a card record to the engine's card data, without its set codes. */
function mapCard(card: IApiCard, patcher: CardPatcher): MappedCard {
    const types = card.types.map((type) => type.slug);
    const isLeader = types.includes('leader');
    const isUpgrade = types.includes('upgrade');
    const isBase = types.includes('base');
    const isEvent = types.includes('event');

    const subtitle = card.subtitle ?? '';
    const title = patcher.correctTitle(card.title, subtitle);

    const keywords = relationNames(card.keywords);

    // The leader's back face (the deployed unit) carries its text and deploy cost. Every other card's secondary
    // text box is either its Piloting ability or, rarely, an "Epic Action"-style ability.
    const auxiliaryText = renderAbilityText(card.auxiliaryText);
    const hasPilotText = !isLeader && keywords.includes('piloting');

    const data: MappedCard = {
        title: normalizeTitle(title),
        subtitle,
        cost: isBase ? null : (isLeader ? card.reverse?.cost : card.cost) ?? null,
        hp: isEvent ? null : card.hp,
        power: isEvent || isBase ? null : card.power,
        text: renderAbilityText(card.abilityText) ?? '',
        deployBox: isLeader ? renderAbilityText(card.reverse?.abilityText) : null,
        epicAction: hasPilotText ? null : auxiliaryText ?? '',
        unique: card.unique === true,
        rules: null,
        upgradePower: isUpgrade ? card.power : null,
        upgradeHp: isUpgrade ? card.hp : null,
        id: card.cardUID.padStart(10, '0'), // the API stores the id as a number, dropping leading zeros
        aspects: relationNames(card.aspects),
        traits: relationNames(card.traits),
        arena: relationNames(card.arenas)[0],
        keywords,
        types,
        internalName: buildInternalName(title, subtitle),
    };

    if (hasPilotText) {
        data.pilotText = auxiliaryText;
    }

    return data;
}

// ############################# Grouping printings into cards #############################

/**
 * Ranks set codes by release date. A set without one is taken to be upcoming, and a set the API does not have (a
 * mocked upcoming set) ranks after all of them.
 */
function buildSetRanker(printings: IApiPrinting[]): (setCode: string) => number {
    const releaseDates = new Map<string, string>();
    for (const printing of printings) {
        releaseDates.set(printing.set.code, printing.set.releaseDate ?? '9999');
    }

    const orderedCodes = [...releaseDates]
        .sort(([codeA, dateA], [codeB, dateB]) => dateA.localeCompare(dateB) || codeA.localeCompare(codeB))
        .map(([code]) => code);
    const ranks = new Map(orderedCodes.map((code, index) => [code, index]));

    return (setCode) => ranks.get(setCode) ?? orderedCodes.length;
}

function compareSetCodes(rankOf: (setCode: string) => number) {
    return (a: ISetCode, b: ISetCode) => (rankOf(a.set) - rankOf(b.set)) || (a.number - b.number);
}

/** The newest printing: the latest set, and in it the lowest card number. */
function newestSetCode(setCodes: ISetCode[], rankOf: (setCode: string) => number): ISetCode {
    const latestRank = Math.max(...setCodes.map((setCode) => rankOf(setCode.set)));
    return setCodes
        .filter((setCode) => rankOf(setCode.set) === latestRank)
        .reduce((lowest, setCode) => (setCode.number < lowest.number ? setCode : lowest));
}

function valuesMatch(field: string, a: unknown, b: unknown): boolean {
    if (Array.isArray(a) && Array.isArray(b) && unorderedFields.has(field)) {
        return JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
    }
    return JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
}

function formatSetCode(setCode: CardDataFile['setId']) {
    return `${setCode.set}_${String(setCode.number).padStart(3, '0')}`;
}

/**
 * Groups printings into one card per internal name. The card record of the earliest printing provides the card's
 * data and id; every printing adds its set code. Throws if two records with the same internal name disagree on a
 * game-relevant field once patched.
 */
function buildOfficialCards(printings: IApiPrinting[], rankOf: (setCode: string) => number, patcher: CardPatcher): CardDataFile[] {
    const byOrder = compareSetCodes(rankOf);
    const sortedPrintings = [...printings].sort((a, b) => byOrder(
        { set: a.set.code, number: a.cardNumber },
        { set: b.set.code, number: b.cardNumber }
    ));

    const mappedRecords = new Map<string, MappedCard>();
    const cards = new Map<string, { data: MappedCard; recordIds: Set<string>; setCodes: ISetCode[] }>();
    const mismatches: string[] = [];

    for (const printing of sortedPrintings) {
        const recordId = printing.card.id;
        let data = mappedRecords.get(recordId);
        if (data == null) {
            data = mapCard(printing.card, patcher);
            patcher.patch(data);
            mappedRecords.set(recordId, data);
        }
        const setCode = { set: printing.set.code, number: printing.cardNumber };

        const card = cards.get(data.internalName);
        if (card == null) {
            cards.set(data.internalName, { data, recordIds: new Set([recordId]), setCodes: [setCode] });
            continue;
        }

        if (!card.setCodes.some((existing) => existing.set === setCode.set && existing.number === setCode.number)) {
            card.setCodes.push(setCode);
        }

        if (!card.recordIds.has(recordId)) {
            card.recordIds.add(recordId);
            for (const field of gameplayFields) {
                if (!valuesMatch(field, card.data[field], data[field])) {
                    mismatches.push(`${data.internalName} (${formatSetCode(card.setCodes[0])} vs ${formatSetCode(setCode)}): ${field} ${JSON.stringify(card.data[field])} vs ${JSON.stringify(data[field])}`);
                }
            }
        }
    }

    if (mismatches.length > 0) {
        throw new Error(
            'Card records with the same title and subtitle disagree on game-relevant fields. Once it is clear which record is right, patch the field in scripts/cardData/patches/ (a patch applies to every record of the card):\n  ' +
            mismatches.join('\n  ')
        );
    }

    return [...cards.values()].map(({ data, setCodes }) => {
        setCodes.sort(byOrder);
        return { ...data, setId: newestSetCode(setCodes, rankOf), setCodes };
    });
}

// ############################# Patches #############################

/** Checks that no two patch files set the same field of the same card, and returns every field patch by card. */
function collectFieldPatches(): Map<string, { source: string; patch: ICardPatch }[]> {
    const patchesByCard = new Map<string, { source: string; patch: ICardPatch }[]>();
    const conflicts: string[] = [];

    for (const [source, patches] of Object.entries(fieldPatchSources)) {
        for (const [internalName, patch] of Object.entries(patches)) {
            const existing = patchesByCard.get(internalName) ?? [];
            for (const other of existing) {
                const sharedFields = Object.keys(patch.fields).filter((field) => field in other.patch.fields);
                if (sharedFields.length > 0) {
                    conflicts.push(`${internalName}: ${sharedFields.join(', ')} patched by both ${other.source} and ${source}`);
                }
            }
            patchesByCard.set(internalName, [...existing, { source, patch }]);
        }
    }

    if (conflicts.length > 0) {
        throw new Error('Patches conflict:\n  ' + conflicts.join('\n  '));
    }

    return patchesByCard;
}

/**
 * Applies the patches in scripts/cardData/patches/ to each card record as it is mapped, so a patch also settles a
 * field on which two records of the same card disagree, and keeps track of which patches the official data still
 * needs.
 */
class CardPatcher {
    private readonly nameCorrections = new Map(Object.entries(nameCorrections));
    private readonly fieldPatches = collectFieldPatches();
    private readonly upgradeStats = new Map(Object.entries(upgradeStats));

    /** Official internal names a name correction was applied to. */
    private readonly correctedNames = new Set<string>();

    /** `source: internalName` of each field patch and upgrade stats entry that found its card. */
    private readonly matched = new Set<string>();

    /** `source: internalName: field` of each patched field (`upgradeStats: internalName` for upgrade stats) that changed a record. */
    private readonly needed = new Set<string>();

    /** The card's title, corrected if the official one is misspelled. */
    public correctTitle(title: string, subtitle: string): string {
        const officialInternalName = buildInternalName(title, subtitle);
        const correction = this.nameCorrections.get(officialInternalName);
        if (correction == null) {
            return title;
        }

        this.correctedNames.add(officialInternalName);
        return correction.title;
    }

    public patch(card: MappedCard) {
        for (const { source, patch } of this.fieldPatches.get(card.internalName) ?? []) {
            this.matched.add(`${source}: ${card.internalName}`);
            for (const [field, value] of Object.entries(patch.fields)) {
                if (!valuesMatch(field, card[field as keyof PatchableCardFields], value)) {
                    this.needed.add(`${source}: ${card.internalName}: ${field}`);
                }
            }
            Object.assign(card, patch.fields);
        }

        const stats = this.upgradeStats.get(card.internalName);
        if (stats != null) {
            const [power, hp] = stats;
            const key = `upgradeStats: ${card.internalName}`;
            const isUpgrade = card.types.includes('upgrade');
            this.matched.add(key);

            // The API has upgrade stats only as an upgrade's power and HP, and gives every upgrade 0/0, so only an
            // upgrade with non-zero stats it agrees with shows that it no longer needs the entry.
            if (!isUpgrade || (power === 0 && hp === 0) || card.upgradePower !== power || card.upgradeHp !== hp) {
                this.needed.add(key);
            }

            card.upgradePower = power;
            card.upgradeHp = hp;

            // an upgrade's printed power and HP are its modifiers
            if (isUpgrade) {
                card.power = power;
                card.hp = hp;
            }
        }
    }

    public addToReport(report: IPatchReport) {
        for (const officialName of this.nameCorrections.keys()) {
            if (!this.correctedNames.has(officialName)) {
                report.obsolete.push(`nameCorrections: ${officialName} (no card has that name any more: check the official title)`);
            }
        }

        for (const [internalName, patches] of this.fieldPatches) {
            for (const { source, patch } of patches) {
                if (!this.matched.has(`${source}: ${internalName}`)) {
                    report.unmatched.push(`${source}: ${internalName}`);
                    continue;
                }

                const fields = Object.keys(patch.fields);
                const alreadyRight = fields.filter((field) => !this.needed.has(`${source}: ${internalName}: ${field}`));
                if (alreadyRight.length === fields.length) {
                    report.obsolete.push(`${source}: ${internalName} (the official data now has ${alreadyRight.join(', ')} right)`);
                } else if (alreadyRight.length > 0) {
                    report.obsolete.push(`${source}: ${internalName}, field(s) ${alreadyRight.join(', ')} (the official data now has them right)`);
                }
            }
        }

        for (const [internalName, [power, hp]] of this.upgradeStats) {
            const key = `upgradeStats: ${internalName}`;
            if (!this.matched.has(key)) {
                report.unmatched.push(key);
            } else if (!this.needed.has(key)) {
                report.obsolete.push(`${key} (the official data now has ${power}/${hp})`);
            }
        }
    }
}

// ############################# Tokens and mocks #############################

function addTokens(officialCards: CardDataFile[], report: IPatchReport): CardDataFile[] {
    const tokenNames = new Set(tokens.map((token) => token.internalName));
    const officialTokens = officialCards.filter((card) => tokenNames.has(card.internalName));

    for (const card of officialTokens) {
        report.notes.push(`tokens: the official listing now has ${card.internalName}; check its data against the definition in patches/tokens.ts`);
    }

    // the definitions here win: the listing has no "token" type
    return [
        ...officialCards.filter((card) => !tokenNames.has(card.internalName)),
        ...tokens.map((token) => ({ ...token })),
    ];
}

function addMocks(cards: CardDataFile[], rankOf: (setCode: string) => number, report: IPatchReport) {
    const officialNames = new Set(cards.map((card) => card.internalName));
    const { mockCardNames, cards: withMocks } = addMockCards(cards) as { mockCardNames: string[]; cards: CardDataFile[] };

    // mocks come first, so a mock wins over an official card of the same name
    const byName = new Map<string, CardDataFile>();
    for (const card of withMocks) {
        if (!byName.has(card.internalName)) {
            byName.set(card.internalName, card);
        }
    }

    for (const mockName of mockCardNames) {
        if (officialNames.has(mockName)) {
            report.notes.push(`mockdata.js: ${mockName} is now in the official data; remove the mock`);
        }
    }

    // a mock reprint can add a set code to an official card, which may now have a newer printing
    for (const card of byName.values()) {
        if (card.setCodes != null) {
            card.setCodes.sort(compareSetCodes(rankOf));
            card.setId = newestSetCode(card.setCodes, rankOf);
        }
    }

    return { mockCardNames, cards: [...byName.values()] };
}

// ############################# Validation and output #############################

function validate(cards: CardDataFile[]) {
    const problems: string[] = [];

    for (const card of cards) {
        if (card.types.includes('base') && (card.traits == null || card.traits.length === 0)) {
            problems.push(`${card.internalName} (${formatSetCode(card.setId)}) is a base without traits: add them in scripts/cardData/patches/cardCorrections.ts (mockdata.js for a mock card)`);
        }

        const needsUpgradeStats = card.types.includes('upgrade') || (card.keywords ?? []).includes('piloting');
        if (needsUpgradeStats && (typeof card.upgradePower !== 'number' || typeof card.upgradeHp !== 'number')) {
            problems.push(`${card.internalName} has no upgrade power/HP: add them to scripts/cardData/patches/upgradeStats.ts (mockdata.js for a mock card)`);
        }
    }

    if (problems.length > 0) {
        throw new Error('Card data is incomplete:\n  ' + problems.join('\n  '));
    }
}

function buildCardLists(cards: CardDataFile[]) {
    const cardMap: CardMapFileEntry[] = [];
    const setCodeMap = new Map<string, string>();
    const allNonLeaderCardTitles = new Set<string>();
    const playableCardTitles = new Set<string>();
    const leaderNames: { name: string; id: string; subtitle: string | null | undefined }[] = [];
    const conflicts: string[] = [];

    // Cards keep the pipeline's order (mocks, official cards by first printing, tokens), as the old API's did: test
    // helpers that pick "the first card" from _cardMap depend on it.
    for (const card of cards) {
        cardMap.push({ id: card.id, internalName: card.internalName, title: card.title, subtitle: card.subtitle, cost: card.cost });

        // tokens have no card number, so no set codes
        for (const setCode of card.setCodes ?? []) {
            const key = formatSetCode(setCode);
            const existingId = setCodeMap.get(key);
            if (existingId != null && existingId !== card.id) {
                conflicts.push(`${key}: ${existingId} and ${card.id} (${card.internalName})`);
            }
            setCodeMap.set(key, card.id);
        }

        if (card.types.includes('leader')) {
            leaderNames.push({ name: card.title, id: formatSetCode(card.setId), subtitle: card.subtitle });
        } else {
            allNonLeaderCardTitles.add(card.title);
            if (!card.types.includes('token') && !card.types.includes('base')) {
                playableCardTitles.add(card.title);
            }
        }
    }

    if (conflicts.length > 0) {
        throw new Error('Two cards have the same set code:\n  ' + conflicts.join('\n  '));
    }

    const sortedSetCodeMap = Object.fromEntries([...setCodeMap].sort(([a], [b]) => a.localeCompare(b)));

    return {
        cardMap,
        setCodeMap: sortedSetCodeMap,
        allNonLeaderCardTitles: [...allNonLeaderCardTitles].sort(),
        playableCardTitles: [...playableCardTitles].sort(),
        leaderNames,
    };
}

async function writeJsonAsync(fileName: string, value: unknown) {
    await fs.writeFile(path.join(pathToJSON, fileName), JSON.stringify(value, null, 2));
}

async function writeOutputAsync(cards: CardDataFile[], mockCardNames: string[]) {
    const { cardMap, setCodeMap, allNonLeaderCardTitles, playableCardTitles, leaderNames } = buildCardLists(cards);

    // Start from an empty folder, so a card that is gone (a removed mock, a renamed card) leaves no file behind.
    const cardFolder = path.join(pathToJSON, 'Card');
    await fs.rm(cardFolder, { recursive: true, force: true });
    await fs.mkdir(cardFolder, { recursive: true });

    await Promise.all(cards.map((card) => writeJsonAsync(`Card/${card.internalName}.json`, card)));

    await writeJsonAsync('_cardMap.json', cardMap);
    await writeJsonAsync('_allNonLeaderCardTitles.json', allNonLeaderCardTitles);
    await writeJsonAsync('_playableCardTitles.json', playableCardTitles);
    await writeJsonAsync('_setCodeMap.json', setCodeMap);
    await writeJsonAsync('_mockCardNames.json', mockCardNames);
    await writeJsonAsync('_leaderNames.json', leaderNames);

    // written last: its presence says the rest is complete
    await fs.writeFile(path.join(pathToJSON, 'card-data-hash.txt'), computeCardDataHash());
}

function printReport(report: IPatchReport) {
    const sections: [string, string[]][] = [
        ['Patches the official data no longer needs (delete them from scripts/cardData/patches/)', report.obsolete],
        ['Patches for cards the official data does not have (check the internal name)', report.unmatched],
        ['Notes', report.notes],
    ];

    if (report.obsolete.length === 0 && report.unmatched.length === 0) {
        console.log('\nEvery patch in scripts/cardData/patches/ is still needed.');
    }

    for (const [heading, lines] of sections) {
        if (lines.length > 0) {
            console.log(`\n${heading}:`);
            for (const line of [...lines].sort()) {
                console.log(`  - ${line}`);
            }
        }
    }
}

async function mainAsync() {
    console.log('downloading card printings');
    const printings = (await Promise.all([PrintingType.Original, PrintingType.Reprint].map(fetchPrintingsAsync))).flat();
    console.log(`downloaded ${printings.length} printings`);

    const report: IPatchReport = { obsolete: [], unmatched: [], notes: [] };
    const rankOf = buildSetRanker(printings);
    const patcher = new CardPatcher();

    const officialCards = buildOfficialCards(printings, rankOf, patcher);
    patcher.addToReport(report);

    const withTokens = addTokens(officialCards, report);
    const { mockCardNames, cards } = addMocks(withTokens, rankOf, report);

    validate(cards);

    console.log('writing card definition files');
    await writeOutputAsync(cards, mockCardNames);

    console.log(`\n${cards.length} card definition files written to ${pathToJSON} (${officialCards.length} official cards, ${tokens.length} tokens, ${mockCardNames.length} mocks)`);
    printReport(report);
}

mainAsync().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
});

// Generates the engine's card data (test/json: ICardDataJson, one file per card, plus the index files) from
// card-data/:
//   1. Map each official record (card-data/official) and apply the corrections in card-data/patches (the run fails
//      if one matches no card).
//   2. Group the records into cards by internal name (title + subtitle), which identifies a card across all of its
//      printings, even where FFG keeps a reprint as a separate card record. A card's id is the record of its
//      earliest printing; every printing adds its set code. Records that share an internal name must agree on every
//      game-relevant field once patched, or the run fails.
//   3. Add the tokens (patches/tokens.ts) and the mocks (card-data/mocks): a card is either mocked or official, so the
//      run fails for a mock with the name or a printing of an official card. Put every list in alphabetical order,
//      validate, and list the cards.
//   4. Translate the card titles and traits a player can name into the other languages the cards are printed in
//      (nameTranslations.ts), from the records' translated titles, official/traitNames.ts and patches/nameTranslations.ts.
// It reads nothing itself: sources.ts loads card-data/.

import fs from 'fs/promises';
import path from 'path';
import type { IMockCard, IMockReprint, IOfficialCard, IPrinting, SetCode, TraitNameTranslations } from '../../card-data/defineCard';
import type { ICardPatch, PatchableCardFields } from '../../card-data/patches';
import {
    fieldPatchSources, nameCorrections, tokens, tokenTitleTranslations, traitTranslationCorrections, uniqueSymbol, upgradeStats
} from '../../card-data/patches';
import { Trait } from '../../server/game/core/Constants';
import type { INameTranslationsJson } from '../../server/utils/cardData/CardDataInterfaces';
import type { CardDataFile, CardMapFileEntry } from './cardDataFile';
import type { MappedCard } from './cardRecord';
import { buildInternalName, compareSetCodes, formatSetCode, mapRecord, newestSetCode, valuesMatch } from './cardRecord';
import { addMockCards, buildMockCard } from './mocks';
import type { ITitledRecord } from './nameTranslations';
import { buildNameTranslations } from './nameTranslations';

/** A record read from a file, with the file's path for messages. */
export interface ISourceFile<T> {
    path: string;
    value: T;
}

/** Everything in card-data/ that the card data is generated from. */
export interface ICardDataSources {
    officialCards: ISourceFile<IOfficialCard>[];
    sets: SetCode[];
    traitNames: TraitNameTranslations;
    mocks: ISourceFile<IMockCard>[];
    mockReprints: IMockReprint[];
}

/** The corrections generation applies: card-data/patches, unless a test gives its own. */
export interface ICardDataPatches {
    fieldPatchSources: typeof fieldPatchSources;
    nameCorrections: typeof nameCorrections;
    tokens: typeof tokens;
    uniqueSymbol: typeof uniqueSymbol;
    upgradeStats: typeof upgradeStats;
    tokenTitleTranslations: typeof tokenTitleTranslations;
    traitTranslationCorrections: typeof traitTranslationCorrections;
}

export const cardDataPatches: ICardDataPatches = {
    fieldPatchSources, nameCorrections, tokens, uniqueSymbol, upgradeStats, tokenTitleTranslations, traitTranslationCorrections,
};

export interface IGenerationReport {

    /** Patches the official data no longer needs, because it already has the patched value. */
    obsolete: string[];

    /** Other things worth a look: tokens the official data now has, mock reprints it already has. */
    notes: string[];

    /**
     * Names left in English because their translations would look the same, which a player could not tell apart. Only
     * `fetch-cards` lists them, as they stay until the official data changes.
     */
    translationClashes: string[];
}

export interface IGeneratedCardData {

    /** Mocks first, then official cards by first printing, then tokens. */
    cards: CardDataFile[];
    mockCardNames: string[];
    officialCardCount: number;

    /** Every name a player can choose from a list, in the other languages, where it differs from English. */
    nameTranslations: INameTranslationsJson;
    report: IGenerationReport;
}

/** The fields two card records with the same internal name must agree on. */
const gameplayFields = [
    'title', 'subtitle', 'cost', 'power', 'hp', 'unique', 'aspects', 'traits', 'keywords', 'arena', 'types',
    'text', 'deployBox', 'epicAction', 'pilotText', 'upgradePower', 'upgradeHp',
] as const satisfies readonly (keyof CardDataFile)[];

/** The fields shown when a mock and an official card clash, to help reconcile them. Text is left out: a mock's is often a placeholder. */
const mockComparedFields = [
    'cost', 'power', 'hp', 'unique', 'aspects', 'traits', 'keywords', 'arena', 'types', 'upgradePower', 'upgradeHp',
] as const satisfies readonly (keyof CardDataFile)[];

/** The lists put in alphabetical order in every card, so the card data does not depend on the order a source gives them in. */
const sortedLists = ['aspects', 'traits', 'keywords', 'backSideAspects', 'backSideTraits'] as const satisfies readonly (keyof CardDataFile)[];

/** Leaders without a deployed unit side (they flip instead), so without a deploy cost, power, HP or arena. */
const leadersThatDoNotDeploy = new Set(['chancellor-palpatine#playing-both-sides']);

// ############################# Patches #############################

/** Checks that no two patch files set the same field of the same card, and returns every field patch by card. */
function collectFieldPatches(sources: ICardDataPatches['fieldPatchSources']): Map<string, { source: string; patch: ICardPatch }[]> {
    const patchesByCard = new Map<string, { source: string; patch: ICardPatch }[]>();
    const conflicts: string[] = [];

    for (const [source, patches] of Object.entries(sources)) {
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
 * Applies the patches in card-data/patches to each card record as it is mapped, so a patch also settles a field on
 * which two records of the same card disagree, and keeps track of which patches the official data still needs.
 */
class CardPatcher {
    private readonly nameCorrections: Map<string, ICardDataPatches['nameCorrections'][string]>;
    private readonly fieldPatches: Map<string, { source: string; patch: ICardPatch }[]>;
    private readonly upgradeStats: Map<string, ICardDataPatches['upgradeStats'][string]>;
    private readonly uniqueSymbol: Map<string, ICardDataPatches['uniqueSymbol'][string]>;

    /** Official internal names a name correction was applied to. */
    private readonly correctedNames = new Set<string>();

    /** `source: internalName` of each field patch and upgrade stats entry that found its card. */
    private readonly matched = new Set<string>();

    /**
     * `source: internalName: field` of each patched field (`upgradeStats: internalName` for upgrade stats) that changed
     * a record.
     */
    private readonly needed = new Set<string>();

    public constructor(patches: ICardDataPatches) {
        this.nameCorrections = new Map(Object.entries(patches.nameCorrections));
        this.fieldPatches = collectFieldPatches(patches.fieldPatchSources);
        this.upgradeStats = new Map(Object.entries(patches.upgradeStats));
        this.uniqueSymbol = new Map(Object.entries(patches.uniqueSymbol));
    }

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

            // FFG has upgrade stats only as an upgrade's power and HP, and gives every upgrade 0/0, so only an upgrade
            // with non-zero stats it agrees with shows that it no longer needs the entry.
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

        for (const field of this.uniqueSymbol.get(card.internalName) ?? []) {
            this.matched.add(`uniqueSymbol: ${card.internalName}`);

            const text = card[field];
            const count = text?.split('Cunning').length ?? 1;
            if (text == null || count === 1) {
                continue; // no "Cunning" any more: reported as no longer needed
            }
            if (count > 2) {
                throw new Error(`uniqueSymbol: ${card.internalName}'s ${field} has "Cunning" more than once, so the unique symbol cannot be told apart from the aspect: correct the ${field} in cardCorrections.ts instead:\n  ${text}`);
            }

            this.needed.add(`uniqueSymbol: ${card.internalName}: ${field}`);
            // some cards print a reminder after the symbol, which would otherwise read "unique (unique)" or "non-unique (non-unique)"
            card[field] = text.replace(/Cunning(?: \((?:non-)?unique\))?/, 'unique');
        }
    }

    /** Adds the patches the official data no longer needs to the report, and returns the patches that found no card. */
    public addToReport(report: IGenerationReport): string[] {
        const unmatched: string[] = [];

        for (const officialName of this.nameCorrections.keys()) {
            if (!this.correctedNames.has(officialName)) {
                report.obsolete.push(`nameCorrections: ${officialName} (no card has that name any more: check the official title)`);
            }
        }

        for (const [internalName, patches] of this.fieldPatches) {
            for (const { source, patch } of patches) {
                if (!this.matched.has(`${source}: ${internalName}`)) {
                    unmatched.push(`${source}: ${internalName}`);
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

        for (const [internalName, fields] of this.uniqueSymbol) {
            if (!this.matched.has(`uniqueSymbol: ${internalName}`)) {
                unmatched.push(`uniqueSymbol: ${internalName}`);
                continue;
            }

            const alreadyRight = fields.filter((field) => !this.needed.has(`uniqueSymbol: ${internalName}: ${field}`));
            if (alreadyRight.length > 0) {
                report.obsolete.push(`uniqueSymbol: ${internalName}, field(s) ${alreadyRight.join(', ')} (no "Cunning" in the official text any more)`);
            }
        }

        for (const [internalName, [power, hp]] of this.upgradeStats) {
            const key = `upgradeStats: ${internalName}`;
            if (!this.matched.has(key)) {
                unmatched.push(key);
            } else if (!this.needed.has(key)) {
                report.obsolete.push(`${key} (the official data now has ${power}/${hp})`);
            }
        }

        return unmatched;
    }
}

// ############################# Grouping records into cards #############################

/**
 * Groups the records into one card per internal name. The record of the earliest printing provides the card's data
 * and id; every printing adds its set code. Throws if two records with the same internal name disagree on a
 * game-relevant field once patched.
 */
function buildOfficialCards(records: ISourceFile<IOfficialCard>[], patcher: CardPatcher) {
    const printings = records
        .flatMap((record) => record.value.printings.map((printing) => ({ record, printing })))
        .sort((a, b) => compareSetCodes(a.printing, b.printing));

    const mappedRecords = new Map<ISourceFile<IOfficialCard>, MappedCard>();
    const cards = new Map<string, { data: MappedCard; records: Set<ISourceFile<IOfficialCard>>; setCodes: IPrinting[] }>();
    const mismatches: string[] = [];

    for (const { record, printing } of printings) {
        let data = mappedRecords.get(record);
        if (data == null) {
            data = mapRecord(record.value, (title, subtitle) => patcher.correctTitle(title, subtitle));
            patcher.patch(data);
            mappedRecords.set(record, data);
        }
        const setCode = { set: printing.set, number: printing.number };

        const card = cards.get(data.internalName);
        if (card == null) {
            cards.set(data.internalName, { data, records: new Set([record]), setCodes: [setCode] });
            continue;
        }

        if (!card.setCodes.some((existing) => existing.set === setCode.set && existing.number === setCode.number)) {
            card.setCodes.push(setCode);
        }

        if (!card.records.has(record)) {
            card.records.add(record);
            for (const field of gameplayFields) {
                if (!valuesMatch(field, card.data[field], data[field])) {
                    mismatches.push(`${data.internalName} (${formatSetCode(card.setCodes[0])} vs ${formatSetCode(setCode)}): ${field} ${JSON.stringify(card.data[field])} vs ${JSON.stringify(data[field])}`);
                }
            }
        }
    }

    if (mismatches.length > 0) {
        throw new Error(
            'Card records with the same title and subtitle disagree on game-relevant fields. Once it is clear which record is right, patch the field in card-data/patches (a patch applies to every record of the card):\n  ' +
            mismatches.join('\n  ')
        );
    }

    const officialCards: CardDataFile[] = [...cards.values()].map(({ data, setCodes }) => {
        setCodes.sort(compareSetCodes);
        return { ...data, setId: newestSetCode(setCodes), setCodes };
    });
    return { officialCards, mappedRecords };
}

/**
 * The records whose titles can be in a list (every one but the leaders'), with their titles as the card data has them,
 * newest printing first: the order they decide a title's translation in.
 */
function listTitledRecords(mappedRecords: Map<ISourceFile<IOfficialCard>, MappedCard>): ITitledRecord[] {
    return [...mappedRecords]
        .filter(([, data]) => !data.types.includes('leader'))
        .map(([{ value }, data]) => ({ newest: newestSetCode(value.printings), title: data.title, translatedTitles: value.translatedTitles }))
        .sort((a, b) => compareSetCodes(b.newest, a.newest))
        .map(({ title, translatedTitles }) => ({ title, translatedTitles }));
}

// ############################# Tokens and mocks #############################

function addTokens(officialCards: CardDataFile[], tokens: CardDataFile[], report: IGenerationReport): CardDataFile[] {
    const tokenNames = new Set(tokens.map((token) => token.internalName));
    const officialTokens = officialCards.filter((card) => tokenNames.has(card.internalName));

    for (const card of officialTokens) {
        report.notes.push(`tokens: the official data now has ${card.internalName}; check its data against the definition in card-data/patches/tokens.ts`);
    }

    // the definitions here win: the official data has no "token" type
    return [
        ...officialCards.filter((card) => !tokenNames.has(card.internalName)),
        ...tokens.map((token) => ({ ...token })),
    ];
}

/** Fails if a mock has the name or a printing of an official card: a card is either mocked or official. */
function checkMocksAreNotOfficial(cards: CardDataFile[], sources: ICardDataSources) {
    const officialByName = new Map(cards.map((card) => [card.internalName, card]));
    const officialBySetCode = new Map(cards.flatMap((card) => (card.setCodes ?? []).map((setCode) => [formatSetCode(setCode), card])));
    const clashes: string[] = [];

    for (const { path, value } of sources.mocks) {
        const mock = buildMockCard(value);
        const official = officialByName.get(mock.internalName) ?? officialBySetCode.get(formatSetCode(mock.setId));
        if (official == null) {
            continue;
        }

        const sameName = official.internalName === mock.internalName;
        const differences = mockComparedFields
            .filter((field) => !valuesMatch(field, mock[field], official[field]))
            .map((field) => `${field} ${JSON.stringify(mock[field])} (mock) vs ${JSON.stringify(official[field])} (official)`);
        clashes.push(
            `${path} ${sameName ? 'is the official card' : `has the printing ${formatSetCode(mock.setId)} of the official card`} ${official.internalName}` +
            (differences.length > 0 ? ` (${differences.join('; ')})` : '')
        );
    }

    if (clashes.length > 0) {
        throw new Error(
            'A card is either mocked or official, and these mocks are official cards. Remove each mock, once a patch in card-data/patches keeps any value the mock has right and FFG has wrong:\n  ' +
            clashes.join('\n  ')
        );
    }
}

function addMocks(cards: CardDataFile[], sources: ICardDataSources, report: IGenerationReport) {
    checkMocksAreNotOfficial(cards, sources);
    const { mockCardNames, cards: withMocks } = addMockCards(cards, sources.mocks.map((mock) => mock.value), sources.mockReprints, report.notes);

    // a mock reprint can add a set code to a card, which may now have a newer printing
    for (const card of withMocks) {
        if (card.setCodes != null) {
            card.setCodes.sort(compareSetCodes);
            card.setId = newestSetCode(card.setCodes);
        }
    }

    return { mockCardNames, cards: withMocks };
}

/** Puts every list of every card in alphabetical order (as new lists: a token's are its definition's). */
function sortLists(cards: CardDataFile[]) {
    for (const card of cards) {
        for (const list of sortedLists) {
            if (card[list] != null) {
                card[list] = [...card[list]].sort();
            }
        }
    }
}

// ############################# Validation #############################

/** The fields a card of its type must have. A leader's cost, power, HP and arena are its deployed side's. */
function requiredFields(card: CardDataFile): (keyof CardDataFile)[] {
    if (card.types.includes('token')) {
        return [];
    }
    if (card.types.includes('leader')) {
        return leadersThatDoNotDeploy.has(card.internalName) ? [] : ['cost', 'power', 'hp', 'arena'];
    }
    if (card.types.includes('unit')) {
        return ['cost', 'power', 'hp', 'arena'];
    }
    if (card.types.includes('base')) {
        return ['hp'];
    }
    return ['cost']; // events and upgrades
}

function validate(cards: CardDataFile[], mockCardNames: string[]) {
    const mocks = new Set(mockCardNames);
    const problems: string[] = [];

    for (const card of cards) {
        const fixIn = mocks.has(card.internalName) ? 'the mock in card-data/mocks' : null;

        if (card.types.includes('base') && (card.traits == null || card.traits.length === 0)) {
            problems.push(`${card.internalName} (${formatSetCode(card.setId)}) is a base without traits: add them in ${fixIn ?? 'card-data/patches/cardCorrections.ts'}`);
        }

        // A leader that deploys as a Pilot says so ("deploy this leader as an upgrade") instead of having Piloting.
        const deploysAsUpgrade = card.types.includes('leader') &&
          [card.text, card.deployBox, card.epicAction].some((text) => text?.includes('as an upgrade'));
        const needsUpgradeStats = card.types.includes('upgrade') || (card.keywords ?? []).includes('piloting') || deploysAsUpgrade;
        if (needsUpgradeStats && (typeof card.upgradePower !== 'number' || typeof card.upgradeHp !== 'number')) {
            problems.push(`${card.internalName} has no upgrade power/HP: add them to ${fixIn ?? 'card-data/patches/upgradeStats.ts'}`);
        }

        const missingFields = requiredFields(card).filter((field) => card[field] == null);
        if (missingFields.length > 0) {
            const them = missingFields.length === 1 ? 'it' : 'them';
            problems.push(`${card.internalName} has no ${missingFields.join(', ')}: add ${them} in ${fixIn ?? 'card-data/patches/cardCorrections.ts'}`);
        }
    }

    if (problems.length > 0) {
        throw new Error('Card data is incomplete:\n  ' + problems.join('\n  '));
    }
}

// ############################# Generation #############################

/** Generates the card data from what is in card-data/. Throws if it is wrong or incomplete. */
export function generateCardData(sources: ICardDataSources, patches: ICardDataPatches = cardDataPatches): IGeneratedCardData {
    const report: IGenerationReport = { obsolete: [], notes: [], translationClashes: [] };

    const patcher = new CardPatcher(patches);

    const { officialCards, mappedRecords } = buildOfficialCards(sources.officialCards, patcher);

    // A patch that finds no card means a renamed card, a typo, or official data that is missing cards: fail rather
    // than generate without it.
    const unmatched = patcher.addToReport(report);
    if (unmatched.length > 0) {
        throw new Error(`Patches for cards the official data does not have (check the internal name):\n  ${unmatched.sort().join('\n  ')}`);
    }

    const withTokens = addTokens(officialCards, patches.tokens, report);
    const { mockCardNames, cards } = addMocks(withTokens, sources, report);
    sortLists(cards);

    validate(cards, mockCardNames);

    const translations = buildNameTranslations({
        cardTitles: buildCardLists(cards).allNonLeaderCardTitles,
        records: listTitledRecords(mappedRecords),
        traits: Object.values(Trait),
        traitNames: sources.traitNames,
        patches,
    });
    if (translations.unmatched.length > 0) {
        throw new Error(`card-data/patches/nameTranslations.ts has entries for names no list offers (check the spelling):\n  ${translations.unmatched.join('\n  ')}`);
    }
    report.obsolete.push(...translations.obsolete);
    report.translationClashes.push(...translations.clashes);

    return { cards, mockCardNames, officialCardCount: officialCards.length, nameTranslations: translations.nameTranslations, report };
}

// ############################# Output #############################

function buildCardLists(cards: CardDataFile[]) {
    const cardMap: CardMapFileEntry[] = [];
    const setCodeMap = new Map<string, string>();
    const allNonLeaderCardTitles = new Set<string>();
    const playableCardTitles = new Set<string>();
    const leaderNames: { name: string; id: string; subtitle: string | null | undefined }[] = [];
    const conflicts: string[] = [];

    // Cards keep the generation's order (mocks, official cards by first printing, tokens): test helpers that pick
    // "the first card" from _cardMap depend on it.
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

/** The files of the card data, by path relative to its folder, as they are written. */
export function renderCardData(generated: IGeneratedCardData): Map<string, string> {
    const { cards, mockCardNames } = generated;
    const { cardMap, setCodeMap, allNonLeaderCardTitles, playableCardTitles, leaderNames } = buildCardLists(cards);
    const json = (value: unknown) => JSON.stringify(value, null, 2);

    const files = new Map<string, string>();
    for (const card of cards) {
        files.set(`Card/${card.internalName}.json`, json(card));
    }
    files.set('_cardMap.json', json(cardMap));
    files.set('_allNonLeaderCardTitles.json', json(allNonLeaderCardTitles));
    files.set('_playableCardTitles.json', json(playableCardTitles));
    files.set('_setCodeMap.json', json(setCodeMap));
    files.set('_mockCardNames.json', json(mockCardNames));
    files.set('_leaderNames.json', json(leaderNames));
    files.set('_nameTranslations.json', json(generated.nameTranslations));

    return files;
}

/**
 * Writes the card data to `folder`, replacing what is there, and `card-data-hash.txt` (the hash of its inputs) last,
 * so an interrupted run never passes for a complete one.
 */
export async function writeCardDataAsync(folder: string, generated: IGeneratedCardData, hash: string) {
    const files = renderCardData(generated);

    await fs.rm(path.join(folder, 'card-data-hash.txt'), { force: true });

    // Start from an empty folder, so a card that is gone (a removed mock, a renamed card) leaves no file behind.
    const cardFolder = path.join(folder, 'Card');
    await fs.rm(cardFolder, { recursive: true, force: true });
    await fs.mkdir(cardFolder, { recursive: true });

    await Promise.all([...files].map(([file, content]) => fs.writeFile(path.join(folder, file), content)));

    await fs.writeFile(path.join(folder, 'card-data-hash.txt'), hash);
}

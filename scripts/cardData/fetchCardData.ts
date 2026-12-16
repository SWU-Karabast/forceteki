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
//   1. Download every printing typed Original or Reprint (variants are other art for the same card, and are skipped),
//      keeping those in a set the server knows (SwuSetId).
//   2. Group the printings into cards by internal name (title + subtitle), which identifies a card across all of its
//      printings, even where the API keeps a reprint as a separate card record. A card's id is the record of its
//      earliest printing; every printing adds its set code. Records that share an internal name must agree on every
//      game-relevant field, or the run fails.
//   3. Apply the corrections in scripts/cardData/patches/ (the run fails if one matches no card), add the tokens and
//      the mock cards (scripts/mockdata.js), validate, and write the files.
//   4. Download the card titles and trait names again in each other language the cards are printed in, for
//      _nameTranslations.json (see nameTranslations.ts).
//   5. Report each patch the official data no longer needs.

import fs from 'fs/promises';
import path from 'path';
import type { INameTranslationsJson, ISetCode } from '../../server/utils/cardData/CardDataInterfaces';
import { CardLanguage } from '../../server/utils/cardData/CardLanguage';
import { SwuSetId } from '../../server/utils/deck/SwuSetData';
import type { CardDataFile, CardMapFileEntry } from './cardDataFile';
import { renderAbilityText } from './abilityText';
import type { IOfficialNames, ITitledRecord } from './nameTranslations';
import { buildNameTranslations, normalizeQuotes, translatedLanguages } from './nameTranslations';
import type { IApiCard, IApiPrinting, IApiRelation } from './officialApi';
import { fetchPrintingsAsync, fetchTraitNamesAsync, PrintingType } from './officialApi';
import type { ICardPatch, PatchableCardFields } from './patches';
import { fieldPatchSources, nameCorrections, tokens, uniqueSymbol, upgradeStats } from './patches';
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

/** The fields a mock card must agree on with the official card that replaces it. Text is left out: a mock's is often a placeholder. */
const mockComparedFields = [
    'cost', 'power', 'hp', 'unique', 'aspects', 'traits', 'keywords', 'arena', 'types', 'upgradePower', 'upgradeHp',
] as const satisfies readonly (keyof CardDataFile)[];

/** Leaders without a deployed unit side (they flip instead), so without a deploy cost, power, HP or arena. */
const leadersThatDoNotDeploy = new Set(['chancellor-palpatine#playing-both-sides']);

/** Fields whose values are unordered lists: compared without regard to order. */
const unorderedFields = new Set<string>(['aspects', 'traits', 'keywords', 'types', 'backSideAspects', 'backSideTraits']);

interface IPatchReport {

    /** Patches the official data no longer needs, because it already has the patched value. */
    obsolete: string[];

    /** Patches for a card the official data does not have (a typo, or the card has been renamed). */
    unmatched: string[];

    /** Other things worth a look: mocks and tokens the official data now has, printings in sets the server does not know. */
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
    const auxiliaryText = renderAbilityText(card.auxiliaryText_html);
    const hasPilotText = !isLeader && keywords.includes('piloting');

    if (card.cardUID == null || card.cardUID === '') {
        throw new Error(`The card record ${card.id} (${title}${subtitle ? ' | ' + subtitle : ''}) has no cardUID`);
    }

    // The API gives every upgrade 0/0, so 0/0 here means unknown: validate() fails unless upgradeStats.ts has the card.
    const hasUpgradeStats = isUpgrade && (card.power || card.hp);

    const data: MappedCard = {
        title: normalizeQuotes(title),
        subtitle,
        cost: isBase ? null : (isLeader ? card.reverse?.cost : card.cost) ?? null,
        hp: isEvent ? null : card.hp,
        power: isEvent || isBase ? null : card.power,
        text: renderAbilityText(card.abilityText_html) ?? '',
        deployBox: isLeader ? renderAbilityText(card.reverse?.abilityText_html) : null,
        epicAction: hasPilotText ? null : auxiliaryText ?? '',
        unique: card.unique === true,
        rules: null, // rulings cost a request per card, and nothing reads them; see card-librarian.md for looking one up
        upgradePower: hasUpgradeStats ? card.power : null,
        upgradeHp: hasUpgradeStats ? card.hp : null,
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
    private readonly uniqueSymbol = new Map(Object.entries(uniqueSymbol));

    /** Official internal names a name correction was applied to. */
    private readonly correctedNames = new Set<string>();

    /** `source: internalName` of each field patch and upgrade stats entry that found its card. */
    private readonly matched = new Set<string>();

    /**
     * `source: internalName: field` of each patched field (`upgradeStats: internalName` for upgrade stats) that changed
     * a record.
     */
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

        for (const [internalName, fields] of this.uniqueSymbol) {
            if (!this.matched.has(`uniqueSymbol: ${internalName}`)) {
                report.unmatched.push(`uniqueSymbol: ${internalName}`);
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
    const officialByName = new Map(cards.map((card) => [card.internalName, card]));
    const officialBySetCode = new Map(cards.flatMap((card) => (card.setCodes ?? []).map((setCode) => [formatSetCode(setCode), card])));
    const { mockCardNames, cards: withMocks } = addMockCards(cards) as { mockCardNames: string[]; cards: CardDataFile[] };

    // mocks come first, so a mock wins over an official card of the same name
    const byName = new Map<string, CardDataFile>();
    for (const card of withMocks) {
        if (!byName.has(card.internalName)) {
            byName.set(card.internalName, card);
        }
    }

    for (const mockName of mockCardNames) {
        const mock = byName.get(mockName);
        if (mock == null) {
            throw new Error(`mockdata.js: the mock ${mockName} is missing from the card list`);
        }

        // A mock replaces the official card with its set number (mockdata.js) even when their names differ.
        for (const setCode of mock.setCodes ?? []) {
            const official = officialBySetCode.get(formatSetCode(setCode));
            if (official != null && official.internalName !== mockName) {
                report.notes.push(`mockdata.js: ${mockName} has the set number ${formatSetCode(setCode)} of the official card ${official.internalName}, which it hides: fix the mock's title or remove the mock`);
            }
        }

        const official = officialByName.get(mockName);
        if (official == null) {
            continue;
        }

        // Check the official card against the mock before the mock goes: the official data can be missing what the
        // mock has right, such as a doubled aspect or upgrade stats.
        const differences = mockComparedFields
            .filter((field) => !valuesMatch(field, mock[field], official[field]))
            .map((field) => `${field} ${JSON.stringify(mock[field])} (mock) vs ${JSON.stringify(official[field])} (official)`);
        report.notes.push(
            `mockdata.js: ${mockName} is now in the official data; remove the mock` +
            (differences.length > 0 ? `, once a patch corrects the official card or the mock turns out to be wrong: ${differences.join('; ')}` : '')
        );

        // keep the official card's printings, so a mock with the wrong number does not lose them
        for (const setCode of official.setCodes ?? []) {
            mock.setCodes ??= [];
            if (!mock.setCodes.some((existing) => existing.set === setCode.set && existing.number === setCode.number)) {
                mock.setCodes.push(setCode);
            }
        }
    }

    // a mock reprint or an official printing can add a set code to a card, which may now have a newer printing
    for (const card of byName.values()) {
        if (card.setCodes != null) {
            card.setCodes.sort(compareSetCodes(rankOf));
            card.setId = newestSetCode(card.setCodes, rankOf);
        }
    }

    return { mockCardNames, cards: [...byName.values()] };
}

// ############################# Validation and output #############################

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

function validate(cards: CardDataFile[]) {
    const problems: string[] = [];

    for (const card of cards) {
        if (card.types.includes('base') && (card.traits == null || card.traits.length === 0)) {
            problems.push(`${card.internalName} (${formatSetCode(card.setId)}) is a base without traits: add them in scripts/cardData/patches/cardCorrections.ts (mockdata.js for a mock card)`);
        }

        // A leader that deploys as a Pilot says so ("deploy this leader as an upgrade") instead of having Piloting.
        const deploysAsUpgrade = card.types.includes('leader') &&
          [card.text, card.deployBox, card.epicAction].some((text) => text?.includes('as an upgrade'));
        const needsUpgradeStats = card.types.includes('upgrade') || (card.keywords ?? []).includes('piloting') || deploysAsUpgrade;
        if (needsUpgradeStats && (typeof card.upgradePower !== 'number' || typeof card.upgradeHp !== 'number')) {
            problems.push(`${card.internalName} has no upgrade power/HP: add them to scripts/cardData/patches/upgradeStats.ts (mockdata.js for a mock card)`);
        }

        const missingFields = requiredFields(card).filter((field) => card[field] == null);
        if (missingFields.length > 0) {
            const them = missingFields.length === 1 ? 'it' : 'them';
            problems.push(`${card.internalName} has no ${missingFields.join(', ')}: add ${them} in scripts/cardData/patches/cardCorrections.ts (mockdata.js for a mock card)`);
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

// ############################# Translated names #############################

/**
 * Lists the records of the cards a title list can hold, newest printing first. Leaders are never in one, so a leader's
 * title does not decide the translation of a unit's with the same name.
 */
function listTitledRecords(printings: IApiPrinting[], rankOf: (setCode: string) => number, patcher: CardPatcher): ITitledRecord[] {
    const byOrder = compareSetCodes(rankOf);

    return printings
        .filter((printing) => !printing.card.types.some((type) => type.slug === 'leader'))
        .sort((a, b) => -byOrder(
            { set: a.set.code, number: a.cardNumber },
            { set: b.set.code, number: b.cardNumber }
        ))
        .map(({ card }) => ({ recordId: card.id, title: normalizeQuotes(patcher.correctTitle(card.title, card.subtitle ?? '')) }));
}

async function downloadNamesAsync(language: CardLanguage, printings: IApiPrinting[]): Promise<IOfficialNames> {
    return {
        titles: new Map(printings.map(({ card }) => [card.id, card.title])),
        traits: await fetchTraitNamesAsync(language),
    };
}

/** Downloads the official names in every language. One language at a time, since each is as big a download as the card pool. */
async function downloadAllNamesAsync(englishPrintings: IApiPrinting[]): Promise<Record<CardLanguage, IOfficialNames>> {
    const names: Partial<Record<CardLanguage, IOfficialNames>> = {
        [CardLanguage.English]: await downloadNamesAsync(CardLanguage.English, englishPrintings),
    };

    for (const language of translatedLanguages) {
        console.log(`downloading card and trait names in '${language}'`);
        names[language] = await downloadNamesAsync(language, await downloadPrintingsAsync(language));
    }

    return names as Record<CardLanguage, IOfficialNames>;
}

async function writeJsonAsync(fileName: string, value: unknown) {
    await fs.writeFile(path.join(pathToJSON, fileName), JSON.stringify(value, null, 2));
}

async function writeOutputAsync(
    cards: CardDataFile[],
    cardLists: ReturnType<typeof buildCardLists>,
    mockCardNames: string[],
    nameTranslations: INameTranslationsJson
) {
    const { cardMap, setCodeMap, allNonLeaderCardTitles, playableCardTitles, leaderNames } = cardLists;

    // Removed first and written last, so an interrupted run never passes for a complete one.
    await fs.rm(path.join(pathToJSON, 'card-data-hash.txt'), { force: true });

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
    await writeJsonAsync('_nameTranslations.json', nameTranslations);

    // written last: its presence says the rest is complete
    await fs.writeFile(path.join(pathToJSON, 'card-data-hash.txt'), computeCardDataHash());
}

function printReport(report: IPatchReport) {
    const sections: [string, string[]][] = [
        ['Patches the official data no longer needs (delete them from scripts/cardData/patches/)', report.obsolete],
        ['Notes', report.notes],
    ];

    if (report.obsolete.length === 0) {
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

/**
 * Keeps the printings in a set the server knows (SwuSetId): the listing could also return promo printings, and the
 * newest printing is the card's setId, which picks its image. A set left out is noted, so a new one is not missed.
 */
function filterKnownSets(printings: IApiPrinting[], report: IPatchReport): IApiPrinting[] {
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
        report.notes.push(`${count} printing(s) in set ${setCode} skipped: it is not in SwuSetId. To include it, add it in server/utils/deck/SwuSetData.ts and bump card-data-version.txt`);
    }

    return kept;
}

/** Downloads every printing of every card: its first and its reprints (variants are other art for the same card). */
async function downloadPrintingsAsync(language: CardLanguage): Promise<IApiPrinting[]> {
    const printingTypes = [PrintingType.Original, PrintingType.Reprint];
    return (await Promise.all(printingTypes.map((printingType) => fetchPrintingsAsync(printingType, language)))).flat();
}

async function mainAsync() {
    const report: IPatchReport = { obsolete: [], unmatched: [], notes: [] };

    console.log('downloading card printings');
    const allPrintings = await downloadPrintingsAsync(CardLanguage.English);
    const printings = filterKnownSets(allPrintings, report);
    console.log(`downloaded ${allPrintings.length} printings (${printings.length} in known sets)`);

    const rankOf = buildSetRanker(printings);
    const patcher = new CardPatcher();

    const officialCards = buildOfficialCards(printings, rankOf, patcher);
    patcher.addToReport(report);

    // A patch that finds no card means a renamed card, a typo, or official data that is missing cards (a short or
    // empty download): fail rather than write it.
    if (report.unmatched.length > 0) {
        const unmatched = [...report.unmatched].sort().join('\n  ');
        throw new Error(`Patches for cards the official data does not have (check the internal name, or whether the download is complete):\n  ${unmatched}`);
    }

    const withTokens = addTokens(officialCards, report);
    const { mockCardNames, cards } = addMocks(withTokens, rankOf, report);

    validate(cards);

    const cardLists = buildCardLists(cards);
    const { nameTranslations, obsolete, notes } = buildNameTranslations({
        cardTitles: cardLists.allNonLeaderCardTitles,
        records: listTitledRecords(printings, rankOf, patcher),
        officialNames: await downloadAllNamesAsync(printings),
    });
    report.obsolete.push(...obsolete);
    report.notes.push(...notes);

    console.log('writing card definition files');
    await writeOutputAsync(cards, cardLists, mockCardNames, nameTranslations);

    console.log(`\n${cards.length} card definition files written to ${pathToJSON} (${officialCards.length} official cards, ${tokens.length} tokens, ${mockCardNames.length} mocks)`);
    printReport(report);
}

mainAsync().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
});

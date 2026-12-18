// What the card data build makes of a card record (card-data/official), shared by `fetch-cards` and `generate-cards`:
// internal names, set order, and the engine's card data a record maps to before patches.

import type { IOfficialCard, IOfficialSet } from '../../card-data/defineCard';
import { SwuSetId } from '../../server/utils/deck/SwuSetData';
import type { CardDataFile } from './cardDataFile';

/** A card record mapped to the engine's card data, before its printings give it set codes. */
export type MappedCard = Omit<CardDataFile, 'setId' | 'setCodes'>;

/** Fields whose values are unordered lists: compared without regard to order. */
const unorderedFields = new Set<string>(['aspects', 'traits', 'keywords', 'types', 'backSideAspects', 'backSideTraits']);

/** The name that identifies a card across all of its printings: `title#subtitle`, lower case and hyphenated. */
export function buildInternalName(title: string, subtitle: string | null | undefined): string {
    const name = title + (subtitle ? '#' + subtitle : '');

    return name
        .normalize('NFD') // remove accents / diacritics (e.g., 'Chirrut Îmwe' -> 'Chirrut Imwe')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^\w\s#]|_/g, '')
        .replace(/\s/g, '-');
}

/** Straight quotes in titles, so the same title is always spelled the same way (e.g., 'Benthic "Two Tubes"'). */
export function normalizeTitle(title: string) {
    return title
        .replace(/“|”/g, '"')
        .replace(/‘|’/g, '\'');
}

/** `SOR_005`. */
export function formatSetCode(setCode: { set: string; number?: number }) {
    return `${setCode.set}_${String(setCode.number).padStart(3, '0')}`;
}

export function valuesMatch(field: string, a: unknown, b: unknown): boolean {
    if (Array.isArray(a) && Array.isArray(b) && unorderedFields.has(field)) {
        return JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
    }
    return JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
}

// ############################# Set order #############################

export type SetRanker = (setCode: string) => number;

/** A set and a number in it: a printing, or a set code of the card data. */
interface ISetNumber {
    set: string;
    number: number;
}

/** The set codes in the order the server lists them (SwuSetId), which is their release order. */
const releaseOrder: string[] = Object.values(SwuSetId).map((setId) => setId.toUpperCase());

/**
 * Ranks set codes by release date. A set without one (not dated yet, or not in the official data at all, like a
 * mocked upcoming set) is taken to be upcoming: those rank after every dated set, in SwuSetId's order.
 */
export function buildSetRanker(sets: IOfficialSet[]): SetRanker {
    const datedCodes = sets
        .filter((set) => set.releaseDate != null)
        .sort((a, b) => (a.releaseDate ?? '').localeCompare(b.releaseDate ?? '') || a.code.localeCompare(b.code))
        .map(({ code }): string => code);
    const ranks = new Map(datedCodes.map((code, index) => [code, index]));

    return (setCode) => ranks.get(setCode) ?? datedCodes.length + (releaseOrder.includes(setCode) ? releaseOrder.indexOf(setCode) : releaseOrder.length);
}

export function compareSetCodes(rankOf: SetRanker) {
    return (a: ISetNumber, b: ISetNumber) => (rankOf(a.set) - rankOf(b.set)) || (a.number - b.number);
}

/** The newest printing: the latest set, and in it the lowest card number. */
export function newestSetCode<T extends ISetNumber>(setCodes: T[], rankOf: SetRanker): T {
    const latestRank = Math.max(...setCodes.map((setCode) => rankOf(setCode.set)));
    return setCodes
        .filter((setCode) => rankOf(setCode.set) === latestRank)
        .reduce((lowest, setCode) => (setCode.number < lowest.number ? setCode : lowest));
}

// ############################# Mapping a record #############################

/** The internal name of a record as FFG spells its title, before any name correction. */
export function officialInternalName(card: Pick<IOfficialCard, 'title' | 'subtitle'>) {
    return buildInternalName(card.title, card.subtitle);
}

/**
 * Maps a record to the engine's card data, before patches. `correctTitle` gives the title with any name correction.
 * The keys are in the order the engine's card files have always had them.
 */
export function mapRecord(card: IOfficialCard, correctTitle: (title: string, subtitle: string) => string): MappedCard {
    const isLeader = card.type === 'leader';
    const isUpgrade = card.type === 'upgrade';

    const subtitle = card.subtitle ?? '';
    const title = correctTitle(card.title, subtitle);
    const keywords = [...card.keywords];
    const hasPilotText = !isLeader && keywords.includes('piloting');

    // FFG gives every upgrade 0/0, so 0/0 here means unknown: generation fails unless upgradeStats.ts has the card.
    const hasUpgradeStats = isUpgrade && (card.power || card.hp);

    const data: MappedCard = {
        title: normalizeTitle(title),
        subtitle,
        cost: card.cost ?? null,
        hp: card.hp ?? null,
        power: card.power ?? null,
        text: card.text ?? '',
        deployBox: card.deployBox ?? null,
        epicAction: hasPilotText ? null : card.epicAction ?? '',
        unique: card.unique === true,
        rules: null, // rulings cost a request per card, and nothing reads them; see card-librarian.md for looking one up
        upgradePower: hasUpgradeStats ? card.power ?? null : null,
        upgradeHp: hasUpgradeStats ? card.hp ?? null : null,
        id: card.id,
        aspects: [...card.aspects],
        traits: [...card.traits],
        arena: card.arena,
        keywords,
        types: [card.type],
        internalName: buildInternalName(title, subtitle),
    };

    if (hasPilotText) {
        data.pilotText = card.pilotText ?? null;
    }

    return data;
}

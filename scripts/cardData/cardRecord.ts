// What the card data build makes of a card record (card-data/official), shared by `fetch-cards` and `generate-cards`:
// internal names, file paths, set order, and the engine's card data a record maps to before patches.

import type { IOfficialCard, IPrinting } from '../../card-data/defineCard';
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

/** Where a card's file goes, relative to card-data/official or card-data/mocks: `SOR/005-luke-skywalker-faithful-friend.ts`. */
export function cardFilePath(printing: IPrinting, internalName: string): string {
    return `${printing.set}/${String(printing.number).padStart(3, '0')}-${internalName.replace('#', '-')}.ts`;
}

export function valuesMatch(field: string, a: unknown, b: unknown): boolean {
    if (Array.isArray(a) && Array.isArray(b) && unorderedFields.has(field)) {
        return JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
    }
    return JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
}

// ############################# Set order #############################

/** A set and a number in it: a printing, or a set code of the card data. */
interface ISetNumber {
    set: string;
    number: number;
}

/**
 * The set codes in release order: the order the server lists them in (SwuSetId), where a new set goes last. Every set
 * of the card data is in it, since a printing in any other set is left out.
 */
const releaseOrder: string[] = Object.values(SwuSetId).map((setId) => setId.toUpperCase());

/** A set's place in release order. A set the server does not know comes after every set it does. */
function releaseRank(setCode: string): number {
    const rank = releaseOrder.indexOf(setCode);
    return rank === -1 ? releaseOrder.length : rank;
}

/** Orders set codes by release. */
export function compareSetsByRelease(a: string, b: string): number {
    return (releaseRank(a) - releaseRank(b)) || a.localeCompare(b);
}

/** Orders printings by release: by set, then by number in the set. */
export function compareSetCodes(a: ISetNumber, b: ISetNumber): number {
    return compareSetsByRelease(a.set, b.set) || (a.number - b.number);
}

/** The newest printing: the latest set, and in it the lowest card number. */
export function newestSetCode<T extends ISetNumber>(setCodes: T[]): T {
    const latestSet = setCodes.map((setCode) => setCode.set).sort(compareSetsByRelease)
        .pop();
    return setCodes
        .filter((setCode) => setCode.set === latestSet)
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

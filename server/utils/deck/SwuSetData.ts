import { SwuGameFormat } from '../../game/core/Constants';

/**
 * The sets the server knows, in release order: a new set goes last. The card data (scripts/cardData) orders a card's
 * printings by it, so it decides which printing is a card's newest (its setId).
 */
export enum SwuSetId {
    SOR = 'sor',
    SHD = 'shd',
    TWI = 'twi',
    JTL = 'jtl',
    LOF = 'lof',
    IBH = 'ibh',
    SEC = 'sec',
    LAW = 'law',
    TS26 = 'ts26',
    ASH = 'ash',
    HMW = 'hmw',
    IC27 = 'ic27',
    SKY = 'sky'
}

export enum BlockId {
    Zero = '0',
    A = 'A',
    B = 'B',
    C = 'C'
}

/**
 * Where a set sits in the release timeline. Drives which card pools include it:
 * - `Released`: in play now — legal under the Current pool (and every later pool).
 * - `Next`: the single upcoming set that releases next — added under the NextSet pool so players can
 *   test the post-release meta, but not yet legal under Current.
 * - `Future`: a set previewing further out than `Next` (e.g. a second, overlapping preview season). Not
 *   part of any constructed pool yet — excluded from Current and NextSet alike so a NextSet meta reflects
 *   only the immediately-upcoming set.
 */
export enum ReleaseStage {
    Released = 'released',
    Next = 'next',
    Future = 'future',
}

export interface ISwuSet {
    id: SwuSetId;
    releaseStage: ReleaseStage;
    mainline: boolean;

    /**
     * How many cards the set has, as printed on each of its cards. It is also the highest number of the
     * set's normal printings; variant printings (Hyperspace, Showcase, …) are numbered above it. Every card
     * shows it, so it is known from the first preview, and it is entered when the set is added here.
     *
     * The card-image tool probes card numbers up to it, refuses an index that lists a card above it,
     * and fails a run when swudb publishes a different count for the set.
     */
    cardCount: number;
}

/** True if the set is released and therefore legal under the Current card pool. */
export function isReleased(set: ISwuSet): boolean {
    return set.releaseStage === ReleaseStage.Released;
}

/**
 * True if the set is in preview: the next set to release, or one previewing further out. The
 * card-image workflow checks swudb for newly revealed cards in these sets.
 */
export function isInPreview(set: ISwuSet): boolean {
    return set.releaseStage === ReleaseStage.Next || set.releaseStage === ReleaseStage.Future;
}

export interface INonRotatingSet extends ISwuSet {
    legalFormats: Set<SwuGameFormat>;
}

export interface IRotationBlock {
    id: BlockId;
    sets: ISwuSet[];
}

export const rotationBlocks: IRotationBlock[] = [
    {
        id: BlockId.Zero,
        sets: [
            { id: SwuSetId.SOR, releaseStage: ReleaseStage.Released, mainline: true, cardCount: 252 },
            { id: SwuSetId.SHD, releaseStage: ReleaseStage.Released, mainline: true, cardCount: 262 },
            { id: SwuSetId.TWI, releaseStage: ReleaseStage.Released, mainline: true, cardCount: 257 }
        ]
    },
    {
        id: BlockId.A,
        sets: [
            { id: SwuSetId.JTL, releaseStage: ReleaseStage.Released, mainline: true, cardCount: 262 },
            { id: SwuSetId.LOF, releaseStage: ReleaseStage.Released, mainline: true, cardCount: 264 },
            { id: SwuSetId.IBH, releaseStage: ReleaseStage.Released, mainline: false, cardCount: 104 },
            { id: SwuSetId.SEC, releaseStage: ReleaseStage.Released, mainline: true, cardCount: 264 }
        ]
    },
    {
        id: BlockId.B,
        sets: [
            { id: SwuSetId.LAW, releaseStage: ReleaseStage.Released, mainline: true, cardCount: 264 },
            { id: SwuSetId.ASH, releaseStage: ReleaseStage.Released, mainline: true, cardCount: 264 },
            { id: SwuSetId.HMW, releaseStage: ReleaseStage.Released, mainline: true, cardCount: 272 },
            { id: SwuSetId.IC27, releaseStage: ReleaseStage.Released, mainline: false, cardCount: 194 }
        ]
    },
    {
        id: BlockId.C,
        sets: [
            { id: SwuSetId.SKY, releaseStage: ReleaseStage.Next, mainline: true, cardCount: 267 }
        ]
    },
];

export const nonRotatingSets: INonRotatingSet[] = [
    {
        id: SwuSetId.TS26,
        legalFormats: new Set([SwuGameFormat.Eternal, SwuGameFormat.FauxSuns]),
        releaseStage: ReleaseStage.Released,
        mainline: false,
        cardCount: 84
    },
];

/**
 * The set with this code, or `undefined` if there is none. Codes match case-insensitively, since image
 * paths and swudb use upper case (`IC27`) where {@link SwuSetId} uses lower case.
 */
export function findSwuSet(setCode: string): ISwuSet | undefined {
    const id = setCode.toLowerCase();
    return [...rotationBlocks.flatMap((block) => block.sets), ...nonRotatingSets].find((set) => set.id === id);
}

/**
 * A card suspended in a format. `name` is the card's internal name (also used as a human-readable label).
 * `expiresWith`, if set, lifts the suspension once that set is in the validated card pool — so a ban that
 * the publisher has said ends with a set's release passes under NextSet immediately, and under Current
 * automatically once that set actually releases (its stage flips to Released), with no further code change.
 */
export interface IBannedCard {
    name: string;
    expiresWith?: SwuSetId;
}

export interface IFormatRules {
    minDeckSize: number;
    maxCardCopies?: number;
    bannedCards: Map<string, IBannedCard>;
    rotationBlockCount?: number;
    leaderCount: number;
}

const bannedPremierCards = new Map<string, IBannedCard>([
    ['5648009238', { name: 'cad-bane#still-faster-than-you' }],
    ['5876721507', { name: 'aggressive-negotiations' }],
    ['6078486694', { name: 'chimaera#a-frightening-reality' }],
    ['6057506500', { name: 'koska-reeves#warrior-of-mandalore' }],
    ['8371755043', { name: 'neel#the-cutest-boy' }],
]);

const bannedEternalCards = new Map<string, IBannedCard>([
    ['4028826022', { name: 'data-vault' }],
]);

export const formatRules = new Map<SwuGameFormat, IFormatRules>([
    [SwuGameFormat.Premier, { minDeckSize: 50, maxCardCopies: 3, rotationBlockCount: 2, bannedCards: bannedPremierCards, leaderCount: 1 }],
    [SwuGameFormat.Eternal, { minDeckSize: 50, maxCardCopies: 3, bannedCards: bannedEternalCards, leaderCount: 1 }],
    [SwuGameFormat.Open, { minDeckSize: 50, maxCardCopies: 3, bannedCards: new Map(), leaderCount: 1 }],
    [SwuGameFormat.Limited, { minDeckSize: 30, bannedCards: new Map(), leaderCount: 1 }],
    [SwuGameFormat.FauxSuns, { minDeckSize: 80, maxCardCopies: 1, bannedCards: new Map(), leaderCount: 2 }],
]);

/**
 * Bundles the set/format data the {@link DeckValidator} reads when computing legal sets. Production uses
 * {@link defaultSetCatalog}; tests can supply an alternate catalog (e.g. one containing a synthetic preview
 * set) so preview/NextSet behaviour can be exercised deterministically regardless of the real release state.
 */
export interface ISetCatalog {
    rotationBlocks: IRotationBlock[];
    nonRotatingSets: INonRotatingSet[];
    formatRules: Map<SwuGameFormat, IFormatRules>;
}

export const defaultSetCatalog: ISetCatalog = { rotationBlocks, nonRotatingSets, formatRules };

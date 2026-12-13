import type { CardDataGetter } from '../cardData/CardDataGetter';
import { cards, overrideNotImplementedCards } from '../../game/cards/Index';
import { Card } from '../../game/core/card/Card';
import { Aspect, CardType, CardPool, SwuGameFormat, WildcardCardType } from '../../game/core/Constants';
import type { IDecklistInternal, ISwuDbFormatCardEntry, IDeckValidationProperties, IDeckbuildingCandidates } from './DeckInterfaces';
import { DecklistLocation, DeckValidationFailureReason, IllegalInFormatReason, type IDeckValidationFailures, type ISwuDbFormatDecklist } from './DeckInterfaces';
import type { ICardDataJson, ISetCode } from '../cardData/CardDataInterfaces';
import { Contract } from '../../game/core/utils/Contract';
import { EnumHelpers } from '../../game/core/utils/EnumHelpers';
import type { ISetCatalog, ISwuSet } from './SwuSetData';
import { defaultSetCatalog, formatRules, isReleased, ReleaseStage, SwuSetId } from './SwuSetData';

const maxCopiesOfCards = new Map([
    ['2177194044', 15], // Swarming Vulture Droid
]);

const minDeckSizeModifier = new Map([
    ['4301437393', -5], // Thermal Oscillator
    ['4028826022', 10], // Data Vault
]);

interface ICardCheckData {
    setId: ISetCode;
    title: string;
    titleAndSubtitle: string;
    type: CardType;
    sets: SwuSetId[];
    aspects: string[];
    implemented: boolean;
    minDeckSizeModifier?: number;
    maxCopiesOfCardOverride?: number;
}

/** The copies of one card in a decklist, totalled across its deck, its sideboard and the card's printings. */
interface ICardCopies {

    /** The set code of the card's first entry, which a copy-limit failure names it by. */
    setCode: string;
    cardData: ICardCheckData;
    count: number;
}

export class DeckValidator {
    private readonly cardData: Map<string, ICardCheckData>;
    private readonly setCodeToId: Map<string, string>;
    private readonly legalCardTitlesCache = new Map<string, ReadonlySet<string>>();

    public static filterOutSideboardingErrors(failures: IDeckValidationFailures): IDeckValidationFailures {
        const filtered: IDeckValidationFailures = {};

        for (const [key, value] of Object.entries(failures)) {
            if (key !== DeckValidationFailureReason.MinMainboardSizeNotMet &&
              key !== DeckValidationFailureReason.MaxSideboardSizeExceeded) {
                filtered[key] = value;
            }
        }

        return filtered;
    }

    public static async createAsync(cardDataGetter: CardDataGetter): Promise<DeckValidator> {
        const allCardsData: ICardDataJson[] = [];
        for (const cardId of cardDataGetter.cardIds) {
            allCardsData.push(await cardDataGetter.getCardAsync(cardId));
        }

        return new DeckValidator(allCardsData, cardDataGetter.setCodeMap);
    }

    public static createForTesting(allCardsData: ICardDataJson[], setCodeToId: Map<string, string>): DeckValidator {
        return new DeckValidator(allCardsData, setCodeToId);
    }

    protected parseSets(cardData: ICardDataJson): SwuSetId[] {
        const setCodes = cardData.setCodes ?? [cardData.setId];
        // Use tryConvertToEnum so cards with unrecognized set codes (e.g. test fixtures) produce an
        // empty array rather than throwing. An empty array means the card matches no legal set and
        // will always fail checkFormatLegality, which is the correct behaviour.
        return EnumHelpers.tryConvertToEnum(setCodes.map((c) => c.set), SwuSetId);
    }

    /**
     * Returns the set/format data used to compute legal sets. Overridable so tests can substitute a catalog
     * that contains a synthetic preview set. Production always uses {@link defaultSetCatalog}.
     */
    protected getSetCatalog(): ISetCatalog {
        return defaultSetCatalog;
    }

    /**
     * Computes the set of legal {@link SwuSetId}s for a given format and card pool combination.
     *
     * For **Open**, all sets are included.
     *
     * For **Limited**, only a single set is legal, unless the card pool is Unlimited in which
     * case all sets are legal. The single legal set is determined by:
     * - {@link CardPool.Current}: the most recently released set
     * - {@link CardPool.NextSet}: the most recent unreleased set
     *
     * For rotating formats (**Premier**), only released rotation blocks are considered
     * under {@link CardPool.Current}, whereas {@link CardPool.NextSet} also includes unreleased blocks.
     * The format's `rotationBlockCount` rule then trims to the latest N blocks.
     *
     * Non-rotating sets (e.g. TS26) are added if their `legalFormats` includes the requested format,
     * subject to the same released/unreleased filtering.
     */
    public static getLegalSets(format: SwuGameFormat, cardPool: CardPool, catalog: ISetCatalog = defaultSetCatalog): Set<SwuSetId> {
        const { rotationBlocks, nonRotatingSets, formatRules } = catalog;

        // Open/Unlimited: all sets including previews, always. Faux Suns with the Unlimited card pool
        // behaves the same way, while keeping its own deck-construction rules (min size, copy limit, leader count).
        if (format === SwuGameFormat.Open || (format === SwuGameFormat.FauxSuns && cardPool === CardPool.Unlimited)) {
            const all = new Set<SwuSetId>(rotationBlocks.flatMap((block) => block.sets.map((s) => s.id)));
            for (const nrs of nonRotatingSets) {
                all.add(nrs.id);
            }
            return all;
        }

        // Limited: restrict to a single set
        if (format === SwuGameFormat.Limited) {
            return DeckValidator.getLimitedLegalSet(cardPool, catalog);
        }

        Contract.assertFalse(cardPool === CardPool.Unlimited, `Card pool '${CardPool.Unlimited}' is not supported for format '${format}'`);

        const rules = formatRules.get(format);

        // Determine candidate rotation blocks
        let candidateBlocks = cardPool === CardPool.Current
            ? rotationBlocks.filter((block) => block.sets.some((s) => isReleased(s)))
            : [...rotationBlocks];

        // Apply rotation window (take the last N blocks)
        if (rules.rotationBlockCount != null) {
            candidateBlocks = candidateBlocks.slice(-rules.rotationBlockCount);
        }

        const legalSets = new Set<SwuSetId>();
        for (const block of candidateBlocks) {
            for (const set of block.sets) {
                if (DeckValidator.isSetInCardPool(set, cardPool)) {
                    legalSets.add(set.id);
                }
            }
        }

        // Add non-rotating sets that are legal in this format
        for (const nrs of nonRotatingSets) {
            if (nrs.legalFormats.has(format) && DeckValidator.isSetInCardPool(nrs, cardPool)) {
                legalSets.add(nrs.id);
            }
        }

        return legalSets;
    }

    /**
     * Whether a set belongs to the given constructed card pool (Current or NextSet):
     * - `Released` sets are always in the pool.
     * - The `Next` set is in the pool only under {@link CardPool.NextSet}.
     * - `Future` sets are never in a constructed pool — they preview further out than the next release, so
     *   including them would make a NextSet meta reflect more than the immediately-upcoming set.
     *
     * Not used for Open (all sets) or Limited (single-set) pools, which compute legality separately.
     */
    private static isSetInCardPool(set: ISwuSet, cardPool: CardPool): boolean {
        if (isReleased(set)) {
            return true;
        }

        return set.releaseStage === ReleaseStage.Next && cardPool === CardPool.NextSet;
    }

    /**
     * Returns the legal sets for Limited format based on the card pool. Only mainline sets are legal in Limited.
     */
    private static getLimitedLegalSet(cardPool: CardPool, catalog: ISetCatalog = defaultSetCatalog): Set<SwuSetId> {
        const allSets = catalog.rotationBlocks.flatMap((block) => block.sets);

        if (cardPool === CardPool.Unlimited) {
            return new Set<SwuSetId>(allSets
                .filter((s) => s.mainline)
                .map((s) => s.id)
            );
        }

        const targetSet = cardPool === CardPool.Current
            ? [...allSets].reverse().find((s) => isReleased(s) && s.mainline)
            : allSets.find((s) => s.releaseStage === ReleaseStage.Next && s.mainline);

        Contract.assertNotNullLike(targetSet, `No ${cardPool === CardPool.Current ? 'released' : 'unreleased'} mainline sets found for Limited format`);

        return new Set<SwuSetId>([targetSet.id]);
    }

    protected constructor(allCardsData: ICardDataJson[], setCodeToId: Map<string, string>) {
        const implementedCardIds = new Set(cards.keys());
        const overrideNotImplementedCardIds = new Set(overrideNotImplementedCards.keys());

        this.cardData = new Map<string, ICardCheckData>();
        this.setCodeToId = setCodeToId;

        for (const cardData of allCardsData) {
            const cardCheckData: ICardCheckData = {
                setId: cardData.setId,
                title: cardData.title,
                titleAndSubtitle: `${cardData.title}${cardData.subtitle ? `, ${cardData.subtitle}` : ''}`,
                type: Card.buildTypeFromPrinted(cardData.types),
                sets: this.parseSets(cardData),
                aspects: cardData.aspects ?? [],
                implemented: !overrideNotImplementedCardIds.has(cardData.id) && (!Card.checkHasNonKeywordAbilityText(cardData) || implementedCardIds.has(cardData.id)),
                minDeckSizeModifier: minDeckSizeModifier.get(cardData.id),
                maxCopiesOfCardOverride: maxCopiesOfCards.get(cardData.id)
            };

            this.cardData.set(cardData.id, cardCheckData);
        }
    }

    public getUnimplementedCards(): { id: string; setId: ISetCode; types: string; titleAndSubtitle: string }[] {
        const unimplementedCards: { id: string; setId: ISetCode; types: string; titleAndSubtitle: string }[] = [];

        for (const [cardId, cardData] of this.cardData) {
            if (!cardData.implemented) {
                unimplementedCards.push({ id: cardId, setId: cardData.setId, types: cardData.type, titleAndSubtitle: cardData.titleAndSubtitle });
            }
        }

        unimplementedCards.sort((a, b) => a.setId.set.localeCompare(b.setId.set) || a.titleAndSubtitle.localeCompare(b.titleAndSubtitle));

        return unimplementedCards;
    }

    /**
     * Returns the titles of non-leader cards that can legally appear in a game of the given format and card
     * pool, for "name a card" prompts. A title counts as legal if at least one non-leader card with that title
     * is in a legal set and not suspended — reprints and same-titled cards with different subtitles keep it
     * available. Tokens are always included since they are created by other cards rather than deckbuilt.
     */
    public getLegalCardTitles(format: SwuGameFormat, cardPool: CardPool): ReadonlySet<string> {
        const cacheKey = `${format}|${cardPool}`;
        const cached = this.legalCardTitlesCache.get(cacheKey);
        if (cached) {
            return cached;
        }

        const legalSets = DeckValidator.getLegalSets(format, cardPool, this.getSetCatalog());
        const legalTitles = new Set<string>();

        for (const [cardId, cardData] of this.cardData) {
            if (cardData.type === CardType.Leader) {
                continue;
            }

            if (EnumHelpers.cardTypeMatches(cardData.type, WildcardCardType.Token) ||
              (cardData.sets.some((set) => legalSets.has(set)) && !this.isSuspended(cardId, format, legalSets))) {
                legalTitles.add(cardData.title);
            }
        }

        this.legalCardTitlesCache.set(cacheKey, legalTitles);
        return legalTitles;
    }

    /**
     * The cards a legal decklist for this format and card pool could use: every card in a legal set that is not
     * suspended, once each under the set code of its own printing, split by where a decklist puts it. In each list the
     * cards whose abilities are implemented come first, then set-code order, so the result is the same on every run.
     */
    public getDeckbuildingCandidates(format: SwuGameFormat, cardPool: CardPool): IDeckbuildingCandidates {
        const legalSets = DeckValidator.getLegalSets(format, cardPool, this.getSetCatalog());
        const byLocation = new Map<DecklistLocation, ICardCheckData[]>([
            [DecklistLocation.Leader, []],
            [DecklistLocation.Base, []],
            [DecklistLocation.Deck, []],
        ]);

        for (const [cardId, cardData] of this.cardData) {
            const location = this.getCardLocation(cardData);
            if (location == null || !cardData.sets.some((set) => legalSets.has(set)) || this.isSuspended(cardId, format, legalSets)) {
                continue;
            }

            byLocation.get(location).push(cardData);
        }

        const toSortedSetCodes = (candidates: ICardCheckData[]) => candidates
            .map((cardData) => ({ setCode: DeckValidator.getSetCode(cardData), implemented: cardData.implemented }))
            .sort((a, b) => Number(b.implemented) - Number(a.implemented) || a.setCode.localeCompare(b.setCode))
            .map((candidate) => candidate.setCode);

        return {
            leaders: toSortedSetCodes(byLocation.get(DecklistLocation.Leader)),
            bases: toSortedSetCodes(byLocation.get(DecklistLocation.Base)),
            deckCards: toSortedSetCodes(byLocation.get(DecklistLocation.Deck)),
        };
    }

    /** The SWUDB set code of a card's own printing, e.g. `SOR_010`. */
    private static getSetCode(cardData: ICardCheckData): string {
        return `${cardData.setId.set}_${String(cardData.setId.number).padStart(3, '0')}`;
    }

    public getMinimumSideboardedDeckSize(baseId: string, format: SwuGameFormat): number {
        const rules = formatRules.get(format);
        Contract.assertNotNullLike(rules, `No format rules found for format '${format}'`);
        const startingDeckSizeValue = rules.minDeckSize;

        const baseData = this.getCardCheckData(baseId);
        if (!baseData) {
            return startingDeckSizeValue;
        }
        return startingDeckSizeValue + (baseData.minDeckSizeModifier ?? 0);
    }

    // update this function if anything affects the sideboard count
    // returns null when the format has no sideboard cap
    public static getMaxSideboardSize(format: SwuGameFormat, cardPool: CardPool): number | null {
        // Sideboard is only restricted in Premier and Eternal. Other modes have no cap.
        if ((format === SwuGameFormat.Premier || format === SwuGameFormat.Eternal) && cardPool === CardPool.Current) {
            return 10;
        }
        return null;
    }

    public getUnimplementedCardsInDeck(deck: IDecklistInternal | ISwuDbFormatDecklist): { id: string; name: string }[] {
        if (!deck) {
            return [];
        }
        const deckCards: ISwuDbFormatCardEntry[] = [...deck.deck, ...(deck.sideboard ?? [])];
        const unimplemented: { id: string; name: string }[] = [];

        // check leader
        const leaderData = this.getCardCheckData(deck.leader.id);
        if (leaderData && !leaderData.implemented) {
            unimplemented.push({ id: deck.leader.id, name: leaderData.titleAndSubtitle });
        }

        // check second leader if present
        const secondLeaderEntry = (deck as ISwuDbFormatDecklist).secondleader ?? (deck as IDecklistInternal).secondLeader;
        if (secondLeaderEntry) {
            const secondLeaderData = this.getCardCheckData(secondLeaderEntry.id);
            if (secondLeaderData && !secondLeaderData.implemented) {
                unimplemented.push({ id: secondLeaderEntry.id, name: secondLeaderData.titleAndSubtitle });
            }
        }

        // check base
        const baseData = this.getCardCheckData(deck.base.id);
        if (baseData && !baseData.implemented) {
            unimplemented.push({ id: deck.base.id, name: baseData.titleAndSubtitle });
        }

        // check other cards
        for (const card of deckCards) {
            const cardData = this.getCardCheckData(card.id);
            if (cardData && !cardData.implemented) {
                unimplemented.push({ id: card.id, name: cardData.titleAndSubtitle });
            }
        }

        return unimplemented;
    }

    // Validate IDecklistInternal
    public validateInternalDeck(deck: IDecklistInternal, properties: IDeckValidationProperties): IDeckValidationFailures {
        return this.validateStructuredDeck(deck, properties);
    }

    // Validate the ISwuDbDeckList
    public validateSwuDbDeck(deck: ISwuDbFormatDecklist, properties: IDeckValidationProperties): IDeckValidationFailures {
        // SWU‑DB decks must not have a second leader in non-TwinSuns formats; all other checks are shared below.
        // TODO: audit other deck builders before shipping — only SWUDB is handled here.
        const rules = formatRules.get(properties.format);
        if (deck?.secondleader && rules?.leaderCount !== 2) {
            return { [DeckValidationFailureReason.TooManyLeaders]: true };
        }
        return this.validateStructuredDeck(deck, properties);
    }

    // Shared structure check + common validation for both deck-list shapes.
    private validateStructuredDeck(deck: IDecklistInternal | ISwuDbFormatDecklist, properties: IDeckValidationProperties): IDeckValidationFailures {
        // Basic structure check (SWU‑DB decks use optional properties, so we check them explicitly)
        if (!deck || !deck.leader || !deck.base || !deck.deck || deck.deck.length === 0) {
            return { [DeckValidationFailureReason.InvalidDeckData]: true };
        }
        return this.validateCommonDeck(deck, properties.format, properties.cardPool);
    }

    private normalizeSetCodeId(id: string): string {
        const underscoreIndex = id.indexOf('_');
        if (underscoreIndex === -1 || id.length - underscoreIndex - 1 >= 3) {
            return id;
        }
        const setCode = id.substring(0, underscoreIndex);
        const cardNumber = id.substring(underscoreIndex + 1);
        return `${setCode}_${cardNumber.padStart(3, '0')}`;
    }

    private normalizeCardEntryIds(entries: ISwuDbFormatCardEntry[]): void {
        for (const entry of entries) {
            entry.id = this.normalizeSetCodeId(entry.id);
        }
    }

    private validateCommonDeck(deck: IDecklistInternal | ISwuDbFormatDecklist, format: SwuGameFormat, cardPool: CardPool): IDeckValidationFailures {
        try {
            // Normalize set code IDs to ensure card numbers are zero-padded (e.g. LAW_3 -> LAW_003)
            deck.leader.id = this.normalizeSetCodeId(deck.leader.id);
            deck.base.id = this.normalizeSetCodeId(deck.base.id);
            this.normalizeCardEntryIds(deck.deck);
            if (deck.sideboard) {
                this.normalizeCardEntryIds(deck.sideboard);
            }

            // Guard against malformed card entries before any counting. The game collapses duplicate
            // card-id entries within a single list to one entry (Deck.convertCardListToMap keeps the last
            // count), and non-integer/negative counts make the size math below meaningless. Either lets a
            // decklist that is actually far smaller than it appears pass the size/copy checks (e.g. padding
            // the mainboard with repeated entries of the same card), so reject them up front so validation
            // reflects what the game will actually build.
            const sideboardEntries = deck.sideboard ?? [];
            if (
                this.hasInvalidCardCounts(deck.deck) ||
                this.hasInvalidCardCounts(sideboardEntries) ||
                this.hasDuplicateCardIds(deck.deck) ||
                this.hasDuplicateCardIds(sideboardEntries)
            ) {
                return { [DeckValidationFailureReason.InvalidDeckData]: true };
            }

            const failures: IDeckValidationFailures = {
                [DeckValidationFailureReason.IllegalInFormat]: [],
                [DeckValidationFailureReason.TooManyCopiesOfCard]: [],
                [DeckValidationFailureReason.UnknownCardId]: [],
                [DeckValidationFailureReason.InvalidDecklistLocation]: []
            };

            // Compute the legal sets for this format + card pool
            const legalSets = DeckValidator.getLegalSets(format, cardPool, this.getSetCatalog());

            // Combine main deck and sideboard cards.
            const deckCards: ISwuDbFormatCardEntry[] = [...deck.deck, ...(deck.sideboard ?? [])];

            const baseData = this.getCardCheckData(deck.base.id);
            const minBoardedSize = this.getMinimumSideboardedDeckSize(deck.base.id, format);
            const decklistCardsCount = this.getTotalCardCount(deckCards);
            const boardedCardsCount = this.getTotalCardCount(deck.deck);
            const sideboardCardsCount = deck.sideboard ? this.getTotalCardCount(deck.sideboard) : 0;

            if (decklistCardsCount < minBoardedSize) {
                failures[DeckValidationFailureReason.MinDecklistSizeNotMet] = {
                    minDecklistSize: minBoardedSize,
                    actualDecklistSize: decklistCardsCount
                };
            }

            if (boardedCardsCount < minBoardedSize) {
                failures[DeckValidationFailureReason.MinMainboardSizeNotMet] = {
                    minBoardedSize: minBoardedSize,
                    actualBoardedSize: boardedCardsCount
                };
            }

            this.checkMaxSideboardSize(sideboardCardsCount, format, cardPool, failures);

            // Validate leader.
            const leaderData = this.getCardCheckData(deck.leader.id);
            if (!leaderData) {
                failures[DeckValidationFailureReason.UnknownCardId].push({ id: deck.leader.id });
            } else {
                this.checkCardLocation(deck.leader, leaderData, DecklistLocation.Leader, failures);
                this.checkFormatLegality(leaderData, format, legalSets, failures);
            }

            // Validate second leader (TwinSuns formats only).
            const rules = formatRules.get(format);
            if (rules?.leaderCount === 2) {
                const secondLeaderEntry = (deck as ISwuDbFormatDecklist).secondleader ?? (deck as IDecklistInternal).secondLeader;

                if (!secondLeaderEntry) {
                    failures[DeckValidationFailureReason.MissingSecondLeader] = true;
                } else {
                    secondLeaderEntry.id = this.normalizeSetCodeId(secondLeaderEntry.id);
                    const secondLeaderData = this.getCardCheckData(secondLeaderEntry.id);
                    if (!secondLeaderData) {
                        failures[DeckValidationFailureReason.UnknownCardId].push({ id: secondLeaderEntry.id });
                    } else {
                        this.checkCardLocation(secondLeaderEntry, secondLeaderData, DecklistLocation.Leader, failures);
                        this.checkFormatLegality(secondLeaderData, format, legalSets, failures);
                        if (leaderData) {
                            this.checkTwinSunsLeaderAspectConflict(leaderData, secondLeaderData, failures);
                            this.checkTwinSunsDuplicateLeaders(deck.leader.id, secondLeaderEntry.id, failures);
                        }
                    }
                }
            } else {
                const secondLeaderEntry = (deck as IDecklistInternal).secondLeader;
                if (secondLeaderEntry) {
                    failures[DeckValidationFailureReason.TooManyLeaders] = true;
                }
            }

            // Validate base.
            if (!baseData) {
                failures[DeckValidationFailureReason.UnknownCardId].push({ id: deck.base.id });
            } else {
                this.checkCardLocation(deck.base, baseData, DecklistLocation.Base, failures);
                this.checkFormatLegality(baseData, format, legalSets, failures);
            }

            // The copy limit applies to each card, not each entry: a card's copies may be split between the deck
            // and the sideboard, and between its printings, each of which is listed under its own set code.
            const copiesPerCard = new Map<string, ICardCopies>();

            // Validate each card in the deck (and sideboard).
            for (const card of deckCards) {
                const cardData = this.getCardCheckData(card.id);

                if (!cardData) {
                    failures[DeckValidationFailureReason.UnknownCardId].push({ id: card.id });
                    continue;
                }

                this.checkCardLocation(card, cardData, DecklistLocation.Deck, failures);
                this.checkFormatLegality(cardData, format, legalSets, failures);

                const cardId = this.setCodeToId.get(card.id);
                const copies = copiesPerCard.get(cardId);
                if (copies) {
                    copies.count += card.count;
                } else {
                    copiesPerCard.set(cardId, { setCode: card.id, cardData, count: card.count });
                }
            }

            for (const copies of copiesPerCard.values()) {
                this.checkMaxCopiesOfCard(copies, format, failures);
            }

            // Remove any failure entries that are empty arrays.
            const failuresCleaned: IDeckValidationFailures = {};
            for (const [key, value] of Object.entries(failures)) {
                if (Array.isArray(value) && value.length === 0) {
                    continue;
                }
                failuresCleaned[key] = value;
            }

            return failuresCleaned;
        } catch (error) {
            console.error(error);
            return { [DeckValidationFailureReason.InvalidDeckData]: true };
        }
    }

    private getCardCheckData(setCode: string): ICardCheckData {
        // slightly confusing - the SWUDB format calls the set code the "id" but we use it to mean the numerical card id
        const cardId = this.setCodeToId.get(setCode);
        return this.cardData.get(cardId);
    }

    protected getCardLocation(cardData: ICardCheckData): DecklistLocation | null {
        switch (cardData.type) {
            case CardType.Leader:
                return DecklistLocation.Leader;
            case CardType.Base:
                return DecklistLocation.Base;
            case CardType.Event:
            case CardType.BasicUnit:
            case CardType.BasicUpgrade:
                return DecklistLocation.Deck;
            case CardType.TokenCard:
            case CardType.TokenUnit:
            case CardType.TokenUpgrade:
                return null;
            default:
                Contract.fail(`Unexpected card type: '${cardData.type}'`);
        }
    }

    protected checkFormatLegality(cardData: ICardCheckData, format: SwuGameFormat, legalSets: Set<SwuSetId>, failures: IDeckValidationFailures) {
        const setCode = DeckValidator.getSetCode(cardData);

        const isLegalInFormat = cardData.sets.some((set) => legalSets.has(set));
        if (!isLegalInFormat) {
            failures[DeckValidationFailureReason.IllegalInFormat].push({
                id: setCode,
                name: cardData.titleAndSubtitle,
                reason: DeckValidator.getIllegalInFormatReason(cardData.sets)
            });
            return;
        }

        if (this.isSuspended(this.setCodeToId.get(setCode), format, legalSets)) {
            failures[DeckValidationFailureReason.IllegalInFormat].push({
                id: setCode,
                name: cardData.titleAndSubtitle,
                reason: IllegalInFormatReason.Suspended
            });
        }
    }

    private isSuspended(cardId: string, format: SwuGameFormat, legalSets: Set<SwuSetId>): boolean {
        const banned = this.getSetCatalog().formatRules.get(format)?.bannedCards.get(cardId);

        // A suspension with an `expiresWith` set lifts once that set is in the pool
        const banExpired = banned?.expiresWith != null && legalSets.has(banned.expiresWith);

        return banned != null && !banExpired;
    }

    /**
     * Determines why a card is not legal in the requested format.
     * - If the card has no recognized sets (e.g. a typo or an unsupported set), the set code is UnknownSet.
     * - Otherwise the card's set simply isn't part of this format's legal pool — whether it rotated out, was
     *   never legal, or is an unreleased preview set: NotLegalInFormat.
     */
    private static getIllegalInFormatReason(sets: SwuSetId[]): IllegalInFormatReason {
        return sets.length === 0 ? IllegalInFormatReason.UnknownSet : IllegalInFormatReason.NotLegalInFormat;
    }

    protected checkCardLocation(card: ISwuDbFormatCardEntry, cardData: ICardCheckData, location: DecklistLocation, failures: IDeckValidationFailures) {
        if (this.getCardLocation(cardData) !== location) {
            failures[DeckValidationFailureReason.InvalidDecklistLocation].push({
                card: { id: card.id, name: cardData.titleAndSubtitle },
                location
            });
        }
    }

    /**
     * Checks if the given leaders are legal for the Twin Suns gamemode
     * @param leader1Data The first leader
     * @param leader2Data The second leader
     * @param failures The validation failures
     */
    protected checkTwinSunsLeaderAspectConflict(leader1Data: ICardCheckData, leader2Data: ICardCheckData, failures: IDeckValidationFailures): void {
        const eitherHasHeroism = leader1Data.aspects.includes(Aspect.Heroism) || leader2Data.aspects.includes(Aspect.Heroism);
        const eitherHasVillainy = leader1Data.aspects.includes(Aspect.Villainy) || leader2Data.aspects.includes(Aspect.Villainy);
        if (eitherHasHeroism && eitherHasVillainy) {
            failures[DeckValidationFailureReason.MixedAlignmentLeaders] = true;
        }
    }

    /**
     * Checks that the two Twin Suns leaders aren't the same card. Compares by underlying card id (not the
     * printed set code) so two different printings of the same leader are still caught as a duplicate.
     * @param leader1SetCode The first leader's (normalized) set code
     * @param leader2SetCode The second leader's (normalized) set code
     * @param failures The validation failures
     */
    protected checkTwinSunsDuplicateLeaders(leader1SetCode: string, leader2SetCode: string, failures: IDeckValidationFailures): void {
        if (this.setCodeToId.get(leader1SetCode) === this.setCodeToId.get(leader2SetCode)) {
            failures[DeckValidationFailureReason.DuplicateLeaders] = true;
        }
    }

    protected checkMaxCopiesOfCard(copies: ICardCopies, format: SwuGameFormat, failures: IDeckValidationFailures) {
        const rules = formatRules.get(format);

        if (!rules.maxCardCopies) {
            return;
        }

        const maxCount = copies.cardData.maxCopiesOfCardOverride ?? rules.maxCardCopies;

        if (copies.count > maxCount) {
            failures[DeckValidationFailureReason.TooManyCopiesOfCard].push({
                card: { id: copies.setCode, name: copies.cardData.titleAndSubtitle },
                maxCopies: maxCount,
                actualCopies: copies.count
            });
        }
    }

    protected checkMaxSideboardSize(sideboardCardsCount: number, format: SwuGameFormat, cardPool: CardPool, failures: IDeckValidationFailures) {
        const maxSideboardSize = DeckValidator.getMaxSideboardSize(format, cardPool);

        // sideboard is not restricted in all formats (e.g. Open)
        if (maxSideboardSize == null) {
            return;
        }

        if (sideboardCardsCount > maxSideboardSize) {
            failures[DeckValidationFailureReason.MaxSideboardSizeExceeded] = {
                maxSideboardSize: maxSideboardSize,
                actualSideboardSize: sideboardCardsCount
            };
        }
    }

    private getTotalCardCount(cardlist: ISwuDbFormatCardEntry[]): number {
        return cardlist.reduce((sum, card) => sum + card.count, 0);
    }

    /** True if any entry has a count that is not a non-negative integer (e.g. a string, float, or NaN). */
    private hasInvalidCardCounts(cardList: ISwuDbFormatCardEntry[]): boolean {
        return cardList.some((card) => !Number.isInteger(card.count) || card.count < 0);
    }

    /**
     * True if the same card id (set code) appears more than once in a single list. The game keeps only the last
     * duplicate (Deck.convertCardListToMap), so duplicates would let the summed validator count exceed the
     * number of cards actually built. A well-formed decklist has each set code at most once per list, though it
     * may list one card under several printings, whose copies the copy limit totals.
     */
    private hasDuplicateCardIds(cardList: ISwuDbFormatCardEntry[]): boolean {
        const seen = new Set<string>();
        for (const card of cardList) {
            if (seen.has(card.id)) {
                return true;
            }
            seen.add(card.id);
        }
        return false;
    }
}

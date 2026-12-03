import { CardPool, SwuGameFormat } from '../../../server/game/core/Constants';
import type { ISwuDbFormatDecklist } from '../../../server/utils/deck/DeckInterfaces';
import type { DeckValidator } from '../../../server/utils/deck/DeckValidator';
import { buildTestDecklist } from '../../../server/utils/deck/TestDecklistBuilder';

export interface IDecklistFixtureOptions {
    format?: SwuGameFormat;
    cardPool?: CardPool;
    name?: string;
    author?: string;

    /** Cards in the sideboard, one copy each of playable cards the main deck does not hold. None by default. */
    sideboardSize?: number;
}

/**
 * Builds decklists in the SWUDB wire format that the lobby and queue endpoints accept.
 *
 * Legal decklists come from {@link buildTestDecklist}, the same builder behind the development-only
 * `/api/test-deck` route: it picks cards from whatever the local card data says is legal for the requested format
 * and card pool rather than hardcoding them, so the fixtures keep working across card data refreshes, and it runs
 * every decklist through the real validator, so a card data change that would invalidate one fails with a clear
 * message instead of surfacing as a confusing 400 in an unrelated spec.
 */
export class DecklistFixtures {
    public constructor(private readonly deckValidator: DeckValidator) {}

    /**
     * A decklist that passes validation for the given format and card pool.
     */
    public validDecklist(options: IDecklistFixtureOptions = {}): ISwuDbFormatDecklist {
        const format = options.format ?? SwuGameFormat.Premier;
        const cardPool = options.cardPool ?? CardPool.Current;
        const decklist = buildTestDecklist(this.deckValidator, {
            format,
            cardPool,
            name: options.name,
            author: options.author ?? 'server-test',
        });

        const sideboardSize = options.sideboardSize ?? 0;
        if (sideboardSize > 0) {
            const inDeck = new Set(decklist.deck.map((entry) => entry.id));
            const unused = this.deckValidator.getDeckbuildingCandidates(format, cardPool).deckCards
                .filter((setCode) => !inDeck.has(setCode));
            if (unused.length < sideboardSize) {
                throw new Error(`DecklistFixtures: only ${unused.length} playable cards are left for a ${sideboardSize} card sideboard`);
            }
            decklist.sideboard = unused.slice(0, sideboardSize).map((id) => ({ id, count: 1 }));
            const failures = this.deckValidator.validateSwuDbDeck(decklist, { format, cardPool });
            if (Object.keys(failures).length > 0) {
                throw new Error(`DecklistFixtures: the decklist with a sideboard is not legal: ${JSON.stringify(failures)}`);
            }
        }

        return decklist;
    }

    /**
     * A decklist that is structurally well formed but too small to be legal, for exercising the
     * rejection path on endpoints that validate decks.
     */
    public undersizedDecklist(options: IDecklistFixtureOptions = {}): ISwuDbFormatDecklist {
        const format = options.format ?? SwuGameFormat.Premier;
        const cardPool = options.cardPool ?? CardPool.Current;
        const { leaders, bases, deckCards } = this.deckValidator.getDeckbuildingCandidates(format, cardPool);

        return {
            metadata: {
                name: options.name ?? 'Undersized Test Deck',
                author: options.author ?? 'server-test',
            },
            leader: { id: leaders[0], count: 1 },
            base: { id: bases[0], count: 1 },
            deck: [{ id: deckCards[0], count: 1 }],
        };
    }
}

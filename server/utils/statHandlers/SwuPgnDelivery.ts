import type { Seat } from '@swupgn/format';
import type { Game } from '../../game/core/Game';
import type { Player } from '../../game/core/Player';
import { seatOf } from '../../game/core/swupgn/FileAssembler';

/**
 * What goes to an account a player linked on another site: their own file, and the data about them that a file may
 * not hold (SWU-PGN SPEC §16.3). Nothing in it describes the other seat (H-06).
 */
export interface ISwuPgnDelivery {

    /** The `perspective` file of the player's seat, in canonical form. */
    pgn: string;
    seat: Seat;

    /** The player's deck id on the receiving site. Left out unless the deck was imported from a link on that site. */
    deckId?: string;

    /** The name the player gave their deck. */
    deckName?: string;
}

/** Whether `link` is a URL on `host` or one of its subdomains. */
function isLinkOnHost(link: string | undefined, host: string): boolean {
    if (!link) {
        return false;
    }
    try {
        const linkHost = new URL(link.trim()).hostname.toLowerCase();
        return linkHost === host || linkHost.endsWith(`.${host}`);
    } catch {
        return false;
    }
}

/**
 * Builds the delivery of `player`'s game to the account they linked on the site at `recipientHost` (`swuforge.com`).
 * Returns null when the game records no SWU-PGN file.
 */
export function buildSwuPgnDelivery(game: Game, player: Player, recipientHost: string): ISwuPgnDelivery | null {
    const writer = game.swuPgnWriter;
    if (!writer) {
        return null;
    }

    const seat = seatOf(game, player);
    const delivery: ISwuPgnDelivery = { pgn: writer.fileFor(seat), seat };

    const deck = player.lobbyDeck;
    // a deck id from any other site is an id on that site, and is not the receiving site's to have
    if (deck?.id && isLinkOnHost(deck.deckLink, recipientHost.toLowerCase())) {
        delivery.deckId = deck.id;
    }
    if (deck?.name) {
        delivery.deckName = deck.name;
    }
    return delivery;
}

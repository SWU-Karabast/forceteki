import { parse } from '@swupgn/format';
import { validate } from '@swupgn/format/validate';
import type { ISwuDbFormatDecklist } from '../../../../server/utils/deck/DeckInterfaces';
import { Lobby } from '../../../../server/gamenode/Lobby';
import { premierBestOfOne } from '../../../helpers/server/MatchConfigs';
import { serverIntegration } from '../../../helpers/server/ServerIntegrationHelper';

/**
 * What a lobby game hands over for an account a player linked on another site (SWU-PGN SPEC §16.3): the player's own
 * file, their seat, and their deck's name and id, which a file may not hold. The site in these specs is swuforge.com.
 */
describe('SWU-PGN delivery of a lobby game', function () {
    const site = 'swuforge.com';

    serverIntegration(function (contextRef) {
        it('is the player\'s own file with their seat and their deck\'s name and id, and nothing about the other seat', async function () {
            const { harness } = contextRef;
            const decklists: ISwuDbFormatDecklist[] = [
                { ...harness.decklists.validDecklist({ name: 'Forge Aggro' }), deckLink: 'https://swuforge.com/decks/forge-deck-1', deckID: 'forge-deck-1' },
                // a deck from elsewhere: the host only starts like the site's
                { ...harness.decklists.validDecklist({ name: 'Elsewhere Control' }), deckLink: 'https://swuforge.com.example.net/decks/other-deck-9', deckID: 'other-deck-9' },
            ];

            const clients = decklists.map(() => harness.createClient());
            for (const [i, client] of clients.entries()) {
                const response = await client.enterQueueAsync({ deck: decklists[i], ...premierBestOfOne });
                expect(response.status).withContext(`${client.id} entering the queue`)
                    .toBe(200);
                await client.connectAsync();
            }
            await harness.clock.advanceAsync(Lobby.QuickLobbyCountdownMs);

            // the delivery is built on the server and reaches no client, so it is read from the lobby
            const lobby = harness.server.testLobbyFor(clients[0].id);
            const [own, other] = clients.map((client) => lobby.swuPgnDeliveryFor(client.id, site));

            expect(Object.keys(own).sort()).toEqual(['deckId', 'deckName', 'pgn', 'seat']);
            expect(own.deckId).toBe('forge-deck-1');
            expect(own.deckName).toBe('Forge Aggro');

            // a deck id from another site stays with that site
            expect(Object.keys(other).sort()).toEqual(['deckName', 'pgn', 'seat']);
            expect(other.deckName).toBe('Elsewhere Control');
            expect([own.seat, other.seat].sort()).toEqual([1, 2]);

            for (const delivery of [own, other]) {
                expect(validate(delivery.pgn).level).withContext(`seat ${delivery.seat}'s file`)
                    .toBe('valid');
                const file = parse(delivery.pgn);
                expect(file.header.Visibility).toBe(`perspective:${delivery.seat}`);
                // the site matches the deck by its cards when it gets no id: the player's own line is whole
                expect(file.decks.find((line) => line.p === delivery.seat).complete).toBeTrue();

                // none of it is in the file
                for (const outside of ['Forge Aggro', 'Elsewhere Control', 'forge-deck-1', 'other-deck-9', lobby.id, 'swuforge']) {
                    expect(delivery.pgn).withContext(`seat ${delivery.seat}'s file`).not.toContain(outside);
                }
            }

            expect(lobby.swuPgnDeliveryFor('nobody-in-this-game', site)).toBeNull();
        });
    });
});

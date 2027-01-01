import { CardPool, SwuGameFormat } from '../../../../server/game/core/Constants';
import { CardLanguage } from '../../../../server/utils/cardData/CardLanguage';
import { premierBestOfOne } from '../../../helpers/server/MatchConfigs';
import { serverIntegration } from '../../../helpers/server/ServerIntegrationHelper';
import type { ITestClientOptions, TestClient } from '../../../helpers/server/TestClient';

/**
 * A card that has its player name another card lists the names in the language that player reads their cards in. A
 * logged-in player's comes from their saved preferences, and an anonymous player's from what their client sends when it
 * connects. How the list is built and answered is in `test/scenarios/CardLanguage.spec.ts`.
 */
describe('Card language', function () {
    // "When Played: Name a card, then an opponent reveals their hand"
    const inspectorsShuttle = { name: 'Inspector\'s Shuttle', setCode: 'SEC_260' };

    serverIntegration(function (contextRef) {
        /** Starts a game where every card either player draws is an Inspector's Shuttle, with `first` to act. */
        async function startGameAsync(first: ITestClientOptions, second: ITestClientOptions): Promise<[TestClient, TestClient]> {
            const { harness } = contextRef;

            // Limited has no limit on copies of a card
            const config = { ...premierBestOfOne, format: SwuGameFormat.Limited, cardPool: CardPool.Unlimited };
            const deck = { ...harness.decklists.validDecklist(config), deck: [{ id: inspectorsShuttle.setCode, count: 40 }] };

            const { owner, guest } = await harness.startLiveGameAsync(first, second, { config, deck, guestDeck: deck });
            await harness.playThroughSetupAsync(owner, guest, owner);
            return [owner, guest];
        }

        /** Has `player` play an Inspector's Shuttle and name `choice`, and returns the names it had to choose from. */
        async function nameCardAsync(player: TestClient, choice: string): Promise<string[]> {
            await player.playFromHandAsync(inspectorsShuttle.name);
            const names = player.prompt.dropdownListOptions;

            await player.chooseListOptionAsync(choice);
            await player.clickButtonAsync('Done');
            return names;
        }

        function loggedInWithCardLanguage(cardLanguage: string): ITestClientOptions {
            return { authenticated: true, profile: { preferences: { gameOptions: { cardLanguage: cardLanguage as CardLanguage } } } };
        }

        it('is what an anonymous player\'s client sent, and what a logged-in player saved', async function () {
            const [anonymous, loggedIn] = await startGameAsync({ cardLanguage: CardLanguage.French }, loggedInWithCardLanguage(CardLanguage.German));

            expect(await nameCardAsync(anonymous, 'Triompher')).not.toContain('Vanquish');
            expect(await nameCardAsync(loggedIn, 'Bezwingen')).not.toContain('Vanquish');

            // the players share one game log, so it has the English names
            for (const player of [anonymous, loggedIn]) {
                expect(player.gameChatLines).toContain(`${anonymous.username} names Vanquish using Inspector's Shuttle`);
                expect(player.gameChatLines).toContain(`${loggedIn.username} names Vanquish using Inspector's Shuttle`);
            }
        });

        it('is English for players who have not chosen one', async function () {
            const [anonymous, loggedIn] = await startGameAsync({}, { authenticated: true });

            expect(await nameCardAsync(anonymous, 'Vanquish')).not.toContain('Triompher');
            expect(await nameCardAsync(loggedIn, 'Vanquish')).not.toContain('Triompher');
        });

        it('is English for players whose choice is not a language the cards are printed in', async function () {
            const [anonymous, loggedIn] = await startGameAsync({ cardLanguage: 'constructor' }, loggedInWithCardLanguage('not a language'));

            expect(await nameCardAsync(anonymous, 'Vanquish')).not.toContain('Triompher');
            expect(await nameCardAsync(loggedIn, 'Vanquish')).not.toContain('Triompher');
        });
    });
});

// Luke Skywalker (Like My Father Before Me) is used throughout as the card that inherits:
// "When Played: You may inherit Jedi. If you do, defeat a non-leader unit."
describe('Purge and inherit', function() {
    integration(function(contextRef) {
        describe('a card purged by inheriting', function() {
            let inheritEvents: any[];

            beforeEach(async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        hand: ['luke-skywalker#like-my-father-before-me'],
                        discard: ['yoda#old-master', 'pyke-sentinel'],
                    },
                    player2: {
                        hand: ['restock'],
                        groundArena: ['clone-trooper'],
                    }
                });

                const { context } = contextRef;

                // Listen for inherit events
                inheritEvents = [];
                context.game.on('onCardInherited', (event) => inheritEvents.push(event));

                // Player 1 plays Luke, inherits Yoda and defeats Clone Trooper
                context.player1.clickCard(context.lukeSkywalker);
                context.player1.clickCard(context.yoda);
                context.player1.clickCard(context.player2.findCardByName('clone-trooper'));
            });

            it('is moved outside the game, owned by the player who inherited it', function () {
                const { context } = contextRef;

                expect(context.yoda).toBeInZone('outsideTheGame', context.player1.player);
                expect(context.player1.player.purgedCards).toEqual([context.yoda]);
                expect(context.player2.player.purgedCards).toEqual([]);
            });

            it('is named on the inherit event, along with the trait it was inherited for', function () {
                const { context } = contextRef;

                expect(inheritEvents.length).toBe(1);
                expect(inheritEvents[0].player).toBe(context.player1.player);
                expect(inheritEvents[0].inheritedTrait).toBe('jedi');
                expect(inheritEvents[0].inheritedCard).toBe(context.yoda);
            });

            it('stays outside the game through the regroup phase, while a defeated token is removed from the game', function () {
                const { context } = contextRef;

                // Defeated Clone Trooper token is outside the game
                const cloneTrooper = context.player2.findCardByName('clone-trooper', 'outsideTheGame');
                expect(cloneTrooper).toBeInZone('outsideTheGame');

                // Move through the regroup phase, token is removed but Yoda remains
                context.moveToNextActionPhase();
                expect(context.yoda).toBeInZone('outsideTheGame', context.player1.player);
                expect(context.player2.player.outsideTheGameZone.cards).not.toContain(cloneTrooper);
            });

            it('can\'t be chosen by an effect that chooses cards in a discard pile', function () {
                const { context } = contextRef;

                // Player 2 plays Restock
                context.player2.clickCard(context.restock);

                // Restock is in its owner's discard pile while it resolves
                expect(context.player2).toBeAbleToSelectExactly([context.pykeSentinel, context.restock]);

                // Choose Pyke Sentinel and finish
                context.player2.clickCard(context.pykeSentinel);
                context.player2.clickDone();
            });

            it('is sent to both players in its owner\'s outside-the-game pile, which leaves out tokens', function () {
                const { context } = contextRef;

                for (const viewer of [context.player1, context.player2]) {
                    const players = context.game.getState(viewer.id).players;

                    expect(players[context.player1.id].cardPiles.outsideTheGame.map((card) => card.uuid)).toEqual([context.yoda.uuid]);

                    // the defeated Clone Trooper token and the Force tokens wait in that zone too, but are not sent
                    expect(players[context.player2.id].cardPiles.outsideTheGame).toEqual([]);
                }
            });
        });

        it('choosing not to inherit should resolve no inherit event and purge nothing', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hand: ['luke-skywalker#like-my-father-before-me'],
                    discard: ['yoda#old-master'],
                },
            });
            const { context } = contextRef;

            // Listen for inherit and purge events
            const inheritEvents = [];
            const purgeEvents = [];
            context.game.on('onCardInherited', (event) => inheritEvents.push(event));
            context.game.on('onCardPurged', (event) => purgeEvents.push(event));

            // Play Luke and choose not to inherit
            context.player1.clickCard(context.lukeSkywalker);
            context.player1.clickPrompt('Choose nothing');

            // No events resolved, Yoda stays in discard
            expect(inheritEvents).toEqual([]);
            expect(purgeEvents).toEqual([]);
            expect(context.yoda).toBeInZone('discard');
            expect(context.player2).toBeActivePlayer();
        });

        it('a card already outside the game should be set up there and serialized there for a bug report', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    outsideTheGame: ['yoda#old-master'],
                },
            });
            const { context } = contextRef;

            // Yoda starts outside the game
            expect(context.yoda).toBeInZone('outsideTheGame', context.player1.player);

            // Bug report serialization lists Yoda for player 1 only
            const state = context.game.captureGameState(context.player1.id);
            expect(state.player1.outsideTheGame).toEqual(['yoda#old-master']);
            expect(state.player2.outsideTheGame).toBeUndefined();
        });
    });
});

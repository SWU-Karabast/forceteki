describe('Luke Skywalker, Like My Father Before Me', function() {
    integration(function(contextRef) {
        describe('Luke\'s when played ability', function() {
            const inheritPrompt = 'Inherit Jedi: choose another Jedi card in your discard pile to purge';

            beforeEach(async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        hand: ['luke-skywalker#like-my-father-before-me'],
                        groundArena: ['battlefield-marine'],
                        discard: ['yoda#old-master', 'sword-and-shield-maneuver', 'pyke-sentinel'],
                    },
                    player2: {
                        groundArena: ['atst'],
                        spaceArena: ['tieln-fighter'],
                        discard: ['obiwan-kenobi#following-fate'],
                        leader: { card: 'darth-vader#dark-lord-of-the-sith', deployed: true },
                    }
                });
            });

            it('should allow inheriting a Jedi card from your discard pile and then defeating a non-leader unit', function () {
                const { context } = contextRef;

                // Play Luke
                context.player1.clickCard(context.lukeSkywalker);

                // Inheriting is optional: any Jedi card in your own discard pile, of any type, or none
                expect(context.player1).toHavePrompt(inheritPrompt);
                expect(context.player1).toBeAbleToSelectExactly([context.yoda, context.swordAndShieldManeuver]);
                expect(context.player1).toHaveExactPromptButtons(['Choose nothing', 'Cancel']);

                // Inherit Yoda
                context.player1.clickCard(context.yoda);
                expect(context.yoda).toBeInZone('outsideTheGame');

                // Defeating is not optional once inherited: any non-leader unit, Luke and other friendly units included
                expect(context.player1).toHavePrompt('Defeat a non-leader unit');
                expect(context.player1).toHaveExactPromptButtons([]);
                expect(context.player1).toBeAbleToSelectExactly([
                    context.lukeSkywalker,
                    context.battlefieldMarine,
                    context.atst,
                    context.tielnFighter
                ]);

                // Defeat AT-ST
                context.player1.clickCard(context.atst);
                expect(context.atst).toBeInZone('discard');
                expect(context.player2).toBeActivePlayer();
            });

            it('should do nothing if the player chooses not to inherit', function () {
                const { context } = contextRef;

                // Play Luke
                context.player1.clickCard(context.lukeSkywalker);
                expect(context.player1).toHavePrompt(inheritPrompt);
                expect(context.player1).toHaveExactPromptButtons(['Choose nothing', 'Cancel']);

                // Choose not to inherit, nothing is purged or defeated
                context.player1.clickPrompt('Choose nothing');
                expect(context.yoda).toBeInZone('discard');
                expect(context.swordAndShieldManeuver).toBeInZone('discard');
                expect(context.atst).toBeInZone('groundArena');
                expect(context.player2).toBeActivePlayer();
            });

            it('should do nothing if the player cancels inheriting', function () {
                const { context } = contextRef;

                // Play Luke
                context.player1.clickCard(context.lukeSkywalker);
                expect(context.player1).toHavePrompt(inheritPrompt);

                // Cancel inheriting, nothing is purged or defeated
                context.player1.clickPrompt('Cancel');
                expect(context.yoda).toBeInZone('discard');
                expect(context.swordAndShieldManeuver).toBeInZone('discard');
                expect(context.atst).toBeInZone('groundArena');
                expect(context.player2).toBeActivePlayer();
            });
        });

        it('Luke\'s when played ability should do nothing if there is no Jedi card in your discard pile', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hand: ['luke-skywalker#like-my-father-before-me'],
                    discard: ['pyke-sentinel'],
                },
                player2: {
                    groundArena: ['atst'],
                    discard: ['yoda#old-master'],
                }
            });
            const { context } = contextRef;

            // Play Luke, no Jedi card in own discard pile so nothing happens
            context.player1.clickCard(context.lukeSkywalker);
            expect(context.yoda).toBeInZone('discard');
            expect(context.atst).toBeInZone('groundArena');
            expect(context.player2).toBeActivePlayer();
        });

        it('Luke\'s Restore 5 should heal 5 damage from his controller\'s base when he attacks', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    groundArena: ['luke-skywalker#like-my-father-before-me'],
                    base: { card: 'echo-base', damage: 8 },
                },
            });
            const { context } = contextRef;

            // Luke attacks the opposing base
            context.player1.clickCard(context.lukeSkywalker);
            context.player1.clickCard(context.p2Base);

            // Restore 5 heals own base, Luke deals 6 to the opposing base
            expect(context.p1Base.damage).toBe(3);
            expect(context.p2Base.damage).toBe(6);
            expect(context.player2).toBeActivePlayer();
        });
    });
});

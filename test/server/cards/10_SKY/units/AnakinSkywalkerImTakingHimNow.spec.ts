describe('Anakin Skywalker, I\'m Taking Him Now', function() {
    integration(function(contextRef) {
        it('should deal 5 damage to an enemy unit when the first option is chosen', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hand: ['anakin-skywalker#im-taking-him-now']
                },
                player2: {
                    groundArena: ['wampa', 'battlefield-marine']
                }
            });

            const { context } = contextRef;

            context.player1.clickCard(context.anakinSkywalker);

            expect(context.player1).toHavePrompt('Choose an effect for Anakin Skywalker');
            context.player1.clickPrompt('Deal 5 damage to an enemy unit');

            expect(context.player1).toBeAbleToSelectExactly([context.wampa, context.battlefieldMarine]);
            context.player1.clickCard(context.wampa);

            expect(context.wampa).toBeInZone('discard');
            expect(context.battlefieldMarine.damage).toBe(0);
            expect(context.player2).toBeActivePlayer();
        });

        it('should deal 2 damage to each enemy unit when the second option is chosen', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hand: ['anakin-skywalker#im-taking-him-now'],
                    groundArena: ['battlefield-marine']
                },
                player2: {
                    groundArena: ['wampa', 'first-legion-snowtrooper'],
                    spaceArena: ['tieln-fighter']
                }
            });

            const { context } = contextRef;

            context.player1.clickCard(context.anakinSkywalker);

            expect(context.player1).toHavePrompt('Choose an effect for Anakin Skywalker');
            context.player1.clickPrompt('Deal 2 damage to each enemy unit');

            // all enemy units take 2, friendly unit is unaffected
            expect(context.wampa.damage).toBe(2);
            expect(context.firstLegionSnowtrooper.damage).toBe(2);
            expect(context.tielnFighter).toBeInZone('discard');
            expect(context.battlefieldMarine.damage).toBe(0);
            expect(context.player2).toBeActivePlayer();
        });

        it('should resolve with no effect when there are no enemy units', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hand: ['anakin-skywalker#im-taking-him-now'],
                    groundArena: ['battlefield-marine']
                }
            });

            const { context } = contextRef;

            context.player1.clickCard(context.anakinSkywalker);

            expect(context.battlefieldMarine.damage).toBe(0);
            expect(context.player2).toBeActivePlayer();
        });
    });
});

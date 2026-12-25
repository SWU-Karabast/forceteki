describe('Admiral Ozzel, In the Hot Seat', function() {
    integration(function(contextRef) {
        describe('Admiral Ozzel\'s When Defeated ability', function() {
            it('should exhaust an enemy unit when defeated by Bolster', async function() {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        hand: ['battlefield-marine'],
                        groundArena: ['admiral-ozzel#in-the-hot-seat']
                    },
                    player2: {
                        groundArena: ['wampa', 'consular-security-force']
                    }
                });

                const { context } = contextRef;

                // Play a friendly unit and sacrifice Ozzel for Bolster 1
                context.player1.clickCard(context.battlefieldMarine);
                expect(context.player1).toHavePassAbilityPrompt('Bolster 1: Defeat Admiral Ozzel to give 1 Experience tokens to Battlefield Marine');
                context.player1.clickPrompt('Trigger');

                expect(context.admiralOzzel).toBeInZone('discard');
                expect(context.battlefieldMarine).toHaveExactUpgradeNames(['experience']);

                // When Defeated trigger: choose an enemy unit to exhaust
                expect(context.player1).toBeAbleToSelectExactly([context.wampa, context.consularSecurityForce]);
                context.player1.clickCard(context.wampa);

                expect(context.wampa.exhausted).toBeTrue();
                expect(context.consularSecurityForce.exhausted).toBeFalse();
                expect(context.player2).toBeActivePlayer();
            });

            it('should exhaust an enemy unit when defeated in combat', async function() {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        groundArena: ['admiral-ozzel#in-the-hot-seat']
                    },
                    player2: {
                        groundArena: ['wampa', 'consular-security-force'],
                        hasInitiative: true
                    }
                });

                const { context } = contextRef;

                // Wampa attacks and defeats Ozzel
                context.player2.clickCard(context.wampa);
                context.player2.clickCard(context.admiralOzzel);
                expect(context.admiralOzzel).toBeInZone('discard');

                // Player 1 chooses an enemy unit to exhaust
                expect(context.player1).toBeAbleToSelectExactly([context.wampa, context.consularSecurityForce]);
                context.player1.clickCard(context.consularSecurityForce);

                expect(context.consularSecurityForce.exhausted).toBeTrue();
            });

            it('should resolve with no effect when there are no enemy units', async function() {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        hand: ['battlefield-marine'],
                        groundArena: ['admiral-ozzel#in-the-hot-seat']
                    }
                });

                const { context } = contextRef;

                context.player1.clickCard(context.battlefieldMarine);
                expect(context.player1).toHavePassAbilityPrompt('Bolster 1: Defeat Admiral Ozzel to give 1 Experience tokens to Battlefield Marine');
                context.player1.clickPrompt('Trigger');

                expect(context.admiralOzzel).toBeInZone('discard');
                expect(context.battlefieldMarine).toHaveExactUpgradeNames(['experience']);
                expect(context.player2).toBeActivePlayer();
            });
        });
    });
});

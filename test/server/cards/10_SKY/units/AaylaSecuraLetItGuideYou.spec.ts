describe('Aayla Secura, Let It Guide You', function() {
    integration(function(contextRef) {
        describe('her On Attack ability', function() {
            it('should cause the next Jedi unit played this phase to enter play ready', async function() {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        hand: ['coleman-trebor#jedi-rescuer'],
                        groundArena: ['aayla-secura#let-it-guide-you'],
                    },
                });

                const { context } = contextRef;

                // attack with Aayla to register the effect
                context.player1.clickCard(context.aaylaSecura);
                context.player1.clickCard(context.p2Base);

                // play a Jedi unit — it enters play ready
                context.player2.passAction();
                context.player1.clickCard(context.colemanTrebor);

                expect(context.colemanTrebor).toBeInZone('groundArena');
                expect(context.colemanTrebor.exhausted).toBe(false);
            });

            it('should not ready a non-Jedi unit and should remain pending for the next Jedi unit', async function() {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        hand: ['warrior-drone', 'coleman-trebor#jedi-rescuer'],
                        groundArena: ['aayla-secura#let-it-guide-you'],
                    },
                });

                const { context } = contextRef;

                context.player1.clickCard(context.aaylaSecura);
                context.player1.clickCard(context.p2Base);

                // non-Jedi unit enters exhausted and does not consume the effect
                context.player2.passAction();
                context.player1.clickCard(context.warriorDrone);
                expect(context.warriorDrone.exhausted).toBe(true);

                // the next Jedi unit still enters ready
                context.player2.passAction();
                context.player1.clickCard(context.colemanTrebor);
                expect(context.colemanTrebor.exhausted).toBe(false);
            });

            it('should be consumed by the first Jedi unit played', async function() {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        hand: ['coleman-trebor#jedi-rescuer', 'kanan-jarrus#revealed-jedi'],
                        groundArena: ['aayla-secura#let-it-guide-you'],
                    },
                });

                const { context } = contextRef;

                context.player1.clickCard(context.aaylaSecura);
                context.player1.clickCard(context.p2Base);

                // first Jedi unit enters ready, consuming the effect
                context.player2.passAction();
                context.player1.clickCard(context.colemanTrebor);
                expect(context.colemanTrebor.exhausted).toBe(false);

                // second Jedi unit enters exhausted
                context.player2.passAction();
                context.player1.clickCard(context.kananJarrus);
                expect(context.kananJarrus.exhausted).toBe(true);
            });

            it('should expire at the end of the phase', async function() {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        hand: ['coleman-trebor#jedi-rescuer'],
                        groundArena: ['aayla-secura#let-it-guide-you'],
                    },
                });

                const { context } = contextRef;

                context.player1.clickCard(context.aaylaSecura);
                context.player1.clickCard(context.p2Base);

                // advance to the next action phase without playing a unit
                context.moveToNextActionPhase();

                // Jedi unit played this phase enters exhausted
                context.player1.clickCard(context.colemanTrebor);
                expect(context.colemanTrebor.exhausted).toBe(true);
            });

            it('should not ready Jedi units played by the opponent', async function() {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        groundArena: ['aayla-secura#let-it-guide-you'],
                    },
                    player2: {
                        hand: ['kanan-jarrus#revealed-jedi'],
                    },
                });

                const { context } = contextRef;

                context.player1.clickCard(context.aaylaSecura);
                context.player1.clickCard(context.p2Base);

                // opponent plays a Jedi unit — it enters exhausted
                context.player2.clickCard(context.kananJarrus);
                expect(context.kananJarrus.exhausted).toBe(true);
            });
        });
    });
});

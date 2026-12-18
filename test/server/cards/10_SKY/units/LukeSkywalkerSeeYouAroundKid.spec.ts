describe('Luke Skywalker, See You Around, Kid', function() {
    integration(function(contextRef) {
        describe('Luke\'s When Played ability', function() {
            beforeEach(async function() {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        hand: ['luke-skywalker#see-you-around-kid'],
                        groundArena: ['battlefield-marine'],
                        spaceArena: ['cartel-spacer']
                    },
                    player2: {
                        groundArena: ['wampa'],
                        spaceArena: ['alliance-xwing']
                    }
                });
            });

            it('should exhaust each other ground unit when Ground is chosen', function() {
                const { context } = contextRef;

                // Play Luke; his own entry does not trigger his Bolster, so the arena prompt appears straight away
                context.player1.clickCard(context.lukeSkywalker);
                expect(context.player1).toHaveExactPromptButtons(['Space', 'Ground']);
                context.player1.clickPrompt('Ground');

                // Only ground units are exhausted
                expect(context.battlefieldMarine.exhausted).toBeTrue();
                expect(context.wampa.exhausted).toBeTrue();
                expect(context.cartelSpacer.exhausted).toBeFalse();
                expect(context.allianceXwing.exhausted).toBeFalse();
                expect(context.lukeSkywalker).toBeInZone('groundArena');
                expect(context.player2).toBeActivePlayer();
            });

            it('should exhaust each other space unit when Space is chosen', function() {
                const { context } = contextRef;

                // Play Luke and choose Space
                context.player1.clickCard(context.lukeSkywalker);
                expect(context.player1).toHaveExactPromptButtons(['Space', 'Ground']);
                context.player1.clickPrompt('Space');

                // Only space units are exhausted
                expect(context.cartelSpacer.exhausted).toBeTrue();
                expect(context.allianceXwing.exhausted).toBeTrue();
                expect(context.battlefieldMarine.exhausted).toBeFalse();
                expect(context.wampa.exhausted).toBeFalse();
                expect(context.lukeSkywalker).toBeInZone('groundArena');
                expect(context.player2).toBeActivePlayer();
            });
        });

        it('should offer both arenas even when one has no units, so an empty arena can be chosen', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hand: ['luke-skywalker#see-you-around-kid'],
                    groundArena: ['battlefield-marine']
                }
            });
            const { context } = contextRef;

            // Play Luke; the space arena is empty but is still offered
            context.player1.clickCard(context.lukeSkywalker);
            expect(context.player1).toHaveExactPromptButtons(['Space', 'Ground']);
            context.player1.clickPrompt('Space');

            // Choosing the empty arena leaves the friendly ground unit ready
            expect(context.battlefieldMarine.exhausted).toBeFalse();
            expect(context.lukeSkywalker).toBeInZone('groundArena');
            expect(context.player2).toBeActivePlayer();
        });

        it('should resolve without error when there are no other units in play', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hand: ['luke-skywalker#see-you-around-kid']
                }
            });
            const { context } = contextRef;

            // Play Luke with no other units in play
            context.player1.clickCard(context.lukeSkywalker);

            expect(context.lukeSkywalker).toBeInZone('groundArena');
            expect(context.player2).toBeActivePlayer();
        });

        it('should be defeated when the regroup phase starts', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    groundArena: ['luke-skywalker#see-you-around-kid', 'battlefield-marine']
                },
                player2: {
                    groundArena: ['wampa']
                }
            });
            const { context } = contextRef;

            // Move to the regroup phase
            context.moveToRegroupPhase();

            // Only Luke is defeated
            expect(context.lukeSkywalker).toBeInZone('discard');
            expect(context.battlefieldMarine).toBeInZone('groundArena');
            expect(context.wampa).toBeInZone('groundArena');
        });

        describe('Luke\'s Bolster keyword', function() {
            const bolsterPrompt = 'Bolster 2: Defeat Luke Skywalker to give 2 Experience tokens to Battlefield Marine';

            beforeEach(async function() {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        hand: ['battlefield-marine'],
                        groundArena: ['luke-skywalker#see-you-around-kid']
                    }
                });
            });

            it('should defeat Luke to give 2 Experience to a friendly unit entering play', function() {
                const { context } = contextRef;

                // Play Battlefield Marine and accept Bolster
                context.player1.clickCard(context.battlefieldMarine);
                expect(context.player1).toHavePassAbilityPrompt(bolsterPrompt);
                context.player1.clickPrompt('Trigger');

                expect(context.lukeSkywalker).toBeInZone('discard');
                expect(context.battlefieldMarine).toHaveExactUpgradeNames(['experience', 'experience']);
                expect(context.player2).toBeActivePlayer();
            });

            it('should leave Luke in play and give no Experience when passed', function() {
                const { context } = contextRef;

                // Play Battlefield Marine and pass on Bolster
                context.player1.clickCard(context.battlefieldMarine);
                expect(context.player1).toHavePassAbilityPrompt(bolsterPrompt);
                context.player1.clickPrompt('Pass');

                expect(context.lukeSkywalker).toBeInZone('groundArena');
                expect(context.battlefieldMarine).toHaveExactUpgradeNames([]);
                expect(context.player2).toBeActivePlayer();
            });
        });
    });
});

describe('Ezra Bridger, Follow the Light', function() {
    integration(function(contextRef) {
        it('should allow discarding a card to return a non-leader unit with the same cost to its owner\'s hand', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hand: ['ezra-bridger#follow-the-light', 'resupply'], // resupply costs 3
                    groundArena: ['wampa'], // costs 4
                    spaceArena: ['cartel-spacer'] // costs 2
                },
                player2: {
                    groundArena: ['superlaser-technician', 'atst', 'swoop-racer'] // costs 3, 6 and 3
                }
            });

            const { context } = contextRef;

            context.player1.clickCard(context.ezraBridger);

            expect(context.player1).toBeAbleToSelectExactly([context.resupply]);
            expect(context.player1).toHavePassAbilityButton();
            expect(context.player1).toHaveChooseNothingButton();

            context.player1.clickCard(context.resupply);
            expect(context.resupply).toBeInZone('discard', context.player1);

            // only cost-3 non-leader units match: Superlaser Technician, Swoop Racer and Ezra himself (cost 3)
            expect(context.player1).toBeAbleToSelectExactly([context.superlaserTechnician, context.swoopRacer, context.ezraBridger]);
            context.player1.clickCard(context.superlaserTechnician);

            expect(context.superlaserTechnician).toBeInZone('hand', context.player2);
            expect(context.wampa).toBeInZone('groundArena');
            expect(context.player2).toBeActivePlayer();
        });

        it('should be able to return a friendly unit', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hand: ['ezra-bridger#follow-the-light', 'resupply'], // resupply costs 3
                    groundArena: ['echo-base-defender'] // costs 3
                }
            });

            const { context } = contextRef;

            context.player1.clickCard(context.ezraBridger);
            context.player1.clickCard(context.resupply);

            expect(context.player1).toBeAbleToSelectExactly([context.echoBaseDefender, context.ezraBridger]);
            context.player1.clickCard(context.echoBaseDefender);

            expect(context.echoBaseDefender).toBeInZone('hand', context.player1);
        });

        it('should be able to target itself', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hand: ['ezra-bridger#follow-the-light', 'resupply'], // resupply costs 3
                }
            });

            const { context } = contextRef;

            context.player1.clickCard(context.ezraBridger);
            context.player1.clickCard(context.resupply);

            // Ezra costs 3, same as the discarded Resupply
            expect(context.player1).toBeAbleToSelectExactly([context.ezraBridger]);
            context.player1.clickCard(context.ezraBridger);

            expect(context.ezraBridger).toBeInZone('hand', context.player1);
        });

        it('should do nothing if passed', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hand: ['ezra-bridger#follow-the-light', 'resupply'],
                },
                player2: {
                    groundArena: ['superlaser-technician']
                }
            });

            const { context } = contextRef;

            context.player1.clickCard(context.ezraBridger);
            context.player1.clickPrompt('Pass');

            expect(context.resupply).toBeInZone('hand', context.player1);
            expect(context.superlaserTechnician).toBeInZone('groundArena');
            expect(context.player2).toBeActivePlayer();
        });

        it('should do nothing if AP choose nothing', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hand: ['ezra-bridger#follow-the-light', 'resupply'],
                },
                player2: {
                    groundArena: ['superlaser-technician']
                }
            });

            const { context } = contextRef;

            context.player1.clickCard(context.ezraBridger);
            context.player1.clickPrompt('Choose nothing');

            expect(context.resupply).toBeInZone('hand', context.player1);
            expect(context.superlaserTechnician).toBeInZone('groundArena');
            expect(context.player2).toBeActivePlayer();
        });

        it('should not be able to target leader units or units with a different cost', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hand: ['ezra-bridger#follow-the-light', 'wampa'], // wampa costs 4
                },
                player2: {
                    leader: { card: 'luke-skywalker#faithful-friend', deployed: true }, // leader unit
                    spaceArena: ['cartel-spacer'] // costs 2, does not match
                }
            });

            const { context } = contextRef;

            context.player1.clickCard(context.ezraBridger);
            context.player1.clickCard(context.wampa);

            // no valid targets (leader can't be returned, cartel-spacer costs 2, no friendly units in play)
            expect(context.wampa).toBeInZone('discard', context.player1);
            expect(context.cartelSpacer).toBeInZone('spaceArena');
            expect(context.lukeSkywalker).toBeInZone('groundArena');
            expect(context.player2).toBeActivePlayer();
        });
    });
});

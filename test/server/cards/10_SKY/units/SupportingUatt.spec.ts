describe('Supporting UA-TT', function() {
    integration(function(contextRef) {
        it('should heal up to 5 damage from among friendly units when played', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hand: ['supporting-uatt'],
                    groundArena: [{ card: 'battlefield-marine', damage: 2 }, { card: 'wampa', damage: 3 }],
                    spaceArena: [{ card: 'cartel-spacer', damage: 1 }],
                },
                player2: {
                    groundArena: [{ card: 'first-legion-snowtrooper', damage: 2 }]
                }
            });

            const { context } = contextRef;

            // play Supporting UA-TT, only friendly units can receive healing
            context.player1.clickCard(context.supportingUatt);
            expect(context.player1).toBeAbleToSelectExactly([context.battlefieldMarine, context.wampa, context.cartelSpacer, context.supportingUatt]);
            context.player1.setDistributeHealingPromptState(new Map([
                [context.battlefieldMarine, 2],
                [context.wampa, 2],
                [context.cartelSpacer, 1],
            ]));

            expect(context.battlefieldMarine.damage).toBe(0);
            expect(context.wampa.damage).toBe(1);
            expect(context.cartelSpacer.damage).toBe(0);
            expect(context.firstLegionSnowtrooper.damage).toBe(2);
            expect(context.player2).toBeActivePlayer();
        });

        it('should allow healing less than 5 damage', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hand: ['supporting-uatt'],
                    groundArena: [{ card: 'wampa', damage: 4 }],
                }
            });

            const { context } = contextRef;

            context.player1.clickCard(context.supportingUatt);
            context.player1.setDistributeHealingPromptState(new Map([
                [context.wampa, 1],
            ]));

            expect(context.wampa.damage).toBe(3);
            expect(context.player2).toBeActivePlayer();
        });

        it('should allow choosing no healing targets', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hand: ['supporting-uatt'],
                    groundArena: [{ card: 'wampa', damage: 4 }],
                }
            });

            const { context } = contextRef;

            context.player1.clickCard(context.supportingUatt);
            context.player1.setDistributeHealingPromptState(new Map());

            expect(context.wampa.damage).toBe(4);
            expect(context.player2).toBeActivePlayer();
        });
    });
});

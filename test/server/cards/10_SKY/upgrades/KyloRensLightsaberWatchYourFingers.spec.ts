describe('Kylo Ren\'s Lightsaber, Watch Your Fingers', function() {
    integration(function(contextRef) {
        const promptTitle = 'While defending, you may have this unit deal combat damage equal to its remaining HP instead of its power';

        it('can have the defending unit deal combat damage equal to its remaining HP instead of its power', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    groundArena: [{ card: 'wampa', upgrades: ['kylo-rens-lightsaber#watch-your-fingers'], damage: 2 }]
                },
                player2: {
                    groundArena: ['atst']
                }
            });

            const { context } = contextRef;

            context.player1.passAction();
            context.player2.clickCard(context.atst);
            context.player2.clickCard(context.wampa);

            expect(context.player1).toHavePassAbilityPrompt(promptTitle);
            context.player1.clickPrompt('Trigger');

            // Wampa has 6 remaining HP (5 base + 3 from upgrade - 2 damage) and 4 power, so AT-ST takes 6 damage instead of 4
            expect(context.atst.damage).toBe(6);
            expect(context.player1).toBeActivePlayer();
        });

        it('deals combat damage equal to power when the ability is passed', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    groundArena: [{ card: 'wampa', upgrades: ['kylo-rens-lightsaber#watch-your-fingers'], damage: 2 }]
                },
                player2: {
                    groundArena: ['atst']
                }
            });

            const { context } = contextRef;

            context.player1.passAction();
            context.player2.clickCard(context.atst);
            context.player2.clickCard(context.wampa);
            context.player1.clickPrompt('Pass');

            expect(context.atst.damage).toBe(4);
            expect(context.player1).toBeActivePlayer();
        });

        it('can only be attached to a non-Vehicle unit', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hand: ['kylo-rens-lightsaber#watch-your-fingers'],
                    groundArena: ['battlefield-marine']
                },
                player2: {
                    groundArena: ['atst']
                }
            });

            const { context } = contextRef;

            context.player1.clickCard(context.kyloRensLightsaber);

            // AT-ST is a Vehicle and cannot be selected
            expect(context.player1).toBeAbleToSelectExactly([context.battlefieldMarine]);
            context.player1.clickCard(context.battlefieldMarine);

            expect(context.battlefieldMarine).toHaveExactUpgradeNames(['kylo-rens-lightsaber#watch-your-fingers']);
        });

        it('is offered in the same trigger window as the unit\'s On Defense ability', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    groundArena: [{ card: 'chirrut-imwe#blind-but-not-deaf', upgrades: ['kylo-rens-lightsaber#watch-your-fingers'], damage: 2 }],
                    hasForceToken: true
                },
                player2: {
                    groundArena: ['wampa'],
                    hasInitiative: true,
                }
            });

            const { context } = contextRef;

            context.player2.clickCard(context.wampa);
            context.player2.clickCard(context.chirrutImwe);

            // Both abilities trigger on attack declaration, so the player chooses resolution order
            expect(context.player1).toHaveExactTriggerResolutionPrompt([
                { title: 'Use the Force to give -2/-0 to the attacker for this attack', optional: true, source: context.chirrutImwe },
                { title: promptTitle, optional: true, source: context.chirrutImwe }
            ]);

            // Resolve the lightsaber trigger first, then Chirrut's On Defense ability
            context.player1.clickTrigger(promptTitle);
            context.player1.clickTrigger('Use the Force to give -2/-0 to the attacker for this attack');

            // Chirrut has 6 remaining HP (5 + 3 upgrade - 2 damage) and deals it instead of its 3 power.
            // Wampa deals 2 back (4 power - 2) for a total of 4 damage on Chirrut.
            expect(context.wampa).toBeInZone('discard');
            expect(context.chirrutImwe.damage).toBe(4);
            expect(context.player1).toBeActivePlayer();
        });
    });
});

describe('Anakin Skywalker, Small Fry', function() {
    integration(function(contextRef) {
        it('should give an Experience token to itself when played while controlling another unique unit', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hand: ['anakin-skywalker#small-fry'],
                    groundArena: ['coleman-trebor#jedi-rescuer'],
                }
            });

            const { context } = contextRef;

            context.player1.clickCard(context.anakinSkywalker);

            expect(context.player2).toBeActivePlayer();
            expect(context.anakinSkywalker).toHaveExactUpgradeNames(['experience']);
        });

        it('should not give an Experience token when it is the only unit controlled', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hand: ['anakin-skywalker#small-fry'],
                }
            });

            const { context } = contextRef;

            context.player1.clickCard(context.anakinSkywalker);

            expect(context.player2).toBeActivePlayer();
            expect(context.anakinSkywalker).not.toHaveExactUpgradeNames(['experience']);
        });

        it('should not give an Experience token when only controlling non-unique units', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hand: ['anakin-skywalker#small-fry'],
                    groundArena: ['battlefield-marine', 'warrior-drone'],
                },
                player2: {
                    groundArena: ['coleman-trebor#jedi-rescuer'],
                }
            });

            const { context } = contextRef;

            context.player1.clickCard(context.anakinSkywalker);

            expect(context.player2).toBeActivePlayer();
            expect(context.anakinSkywalker).not.toHaveExactUpgradeNames(['experience']);
        });
    });
});

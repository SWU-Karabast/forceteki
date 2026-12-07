describe('Darth Vader, Fueled by Hate', function() {
    integration(function(contextRef) {
        it('should get +2/+0 for each card named Anakin Skywalker in the discard pile', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    groundArena: ['darth-vader#fueled-by-hate'],
                    discard: ['anakin-skywalker#small-fry']
                }
            });

            const { context } = contextRef;

            expect(context.darthVader.getPower()).toBe(6);
            expect(context.darthVader.getHp()).toBe(8);
        });

        it('should have its printed power with no card named Anakin Skywalker in the discard pile', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    groundArena: ['darth-vader#fueled-by-hate'],
                    discard: ['battlefield-marine']
                },
                player2: {
                    discard: ['anakin-skywalker#small-fry']
                }
            });

            const { context } = contextRef;

            expect(context.darthVader.getPower()).toBe(4);
        });

        it('should gain Saboteur while it has 10 or more power', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    groundArena: ['darth-vader#fueled-by-hate'],
                    discard: [
                        'anakin-skywalker#small-fry',
                        'anakin-skywalker#im-taking-him-now',
                        'anakin-skywalker#im-taking-him-now',
                    ]
                },
                player2: {
                    groundArena: [{ card: 'wampa', upgrades: ['shield'] }]
                }
            });

            const { context } = contextRef;

            expect(context.darthVader.getPower()).toBe(10);

            // Saboteur defeats the shield before combat damage, so Wampa takes full damage and is defeated
            context.player1.clickCard(context.darthVader);
            context.player1.clickCard(context.wampa);

            expect(context.wampa).toBeInZone('discard');
            expect(context.player2).toBeActivePlayer();
        });

        it('should not gain Saboteur below 10 power', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    groundArena: ['darth-vader#fueled-by-hate'],
                    discard: [
                        'anakin-skywalker#small-fry',
                        'anakin-skywalker#im-taking-him-now'
                    ]
                },
                player2: {
                    groundArena: [{ card: 'wampa', upgrades: ['shield'] }]
                }
            });

            const { context } = contextRef;

            expect(context.darthVader.getPower()).toBe(8);
            expect(context.darthVader.hasSomeKeyword('saboteur')).toBeFalse();

            // without Saboteur, the shield prevents the combat damage
            context.player1.clickCard(context.darthVader);
            context.player1.clickCard(context.wampa);

            expect(context.wampa).toBeInZone('groundArena');
            expect(context.wampa.damage).toBe(0);
            expect(context.wampa).toHaveExactUpgradeNames([]);
        });
    });
});

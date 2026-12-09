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

        it('should update his power mid-attack when a card named Anakin Skywalker enters the discard pile during the attack', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    groundArena: [{ card: 'darth-vader#fueled-by-hate', upgrades: ['battle-fury'] }],
                    hand: ['anakin-skywalker#small-fry'],
                    discard: ['anakin-skywalker#im-taking-him-now']
                },
                player2: {
                    groundArena: ['chewbacca#pykesbane'] // 10 hp: survives 9 damage but not 11
                }
            });

            const { context } = contextRef;

            // 4 printed + 3 from battle fury + 2 for the one anakin in discard
            expect(context.darthVader.getPower()).toBe(9);

            context.player1.clickCard(context.darthVader);
            context.player1.clickCard(context.chewbaccaPykesbane);

            // battle fury's on-attack trigger discards the anakin from hand mid-attack: 2 anakins -> power 11
            expect(context.player1).toBeAbleToSelectExactly([context.anakinSkywalkerSmallFry]);
            context.player1.clickCard(context.anakinSkywalkerSmallFry);

            // the recount applies to this attack's combat damage: chewbacca (10 hp) is defeated where 9 power would have left him standing
            expect(context.chewbaccaPykesbane).toBeInZone('discard');
            expect(context.anakinSkywalkerSmallFry).toBeInZone('discard', context.player1);
            expect(context.darthVader.getPower()).toBe(11);
        });

        it('should not apply saboteur gained mid-attack to the current attack', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    groundArena: [{ card: 'darth-vader#fueled-by-hate', upgrades: ['battle-fury'] }],
                    hand: ['anakin-skywalker#small-fry'],
                    discard: ['anakin-skywalker#im-taking-him-now']
                },
                player2: {
                    groundArena: [{ card: 'wampa', upgrades: ['shield'] }]
                }
            });

            const { context } = contextRef;

            // no saboteur below 10 power
            expect(context.darthVader.getPower()).toBe(9);
            expect(context.darthVader.hasSomeKeyword('saboteur')).toBeFalse();

            context.player1.clickCard(context.darthVader);
            context.player1.clickCard(context.wampa);

            // battle fury's on-attack trigger discards the anakin from hand mid-attack: power goes to 11
            context.player1.clickCard(context.anakinSkywalkerSmallFry);

            // saboteur's defeat-shields ability is registered when the attack is declared, before the discard
            // happens, so wampa's shield still prevents the combat damage this attack
            expect(context.wampa).toBeInZone('groundArena');
            expect(context.wampa.damage).toBe(0);
            expect(context.wampa).toHaveExactUpgradeNames([]);

            // but the keyword is gained for subsequent attacks
            expect(context.darthVader.getPower()).toBe(11);
            expect(context.darthVader.hasSomeKeyword('saboteur')).toBeTrue();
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

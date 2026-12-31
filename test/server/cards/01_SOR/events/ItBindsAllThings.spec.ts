describe('It Binds All Things', function() {
    integration(function(contextRef) {
        describe('It Binds All Things\'s ability', function() {
            beforeEach(function () {
                return contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        hand: ['it-binds-all-things'],
                        groundArena: ['yoda#old-master'],
                        leader: { card: 'leia-organa#alliance-general', deployed: true, damage: 2 }
                    },
                    player2: {
                        groundArena: ['atst'],
                        spaceArena: ['tieln-fighter'],
                        leader: { card: 'han-solo#audacious-smuggler', deployed: true }
                    }
                });
            });

            it('should heal damage from one unit and deal damage to another unit', function () {
                const { context } = contextRef;

                context.player1.clickCard(context.itBindsAllThings);

                // select card to give healing
                expect(context.player1).toBeAbleToSelectExactly([context.yoda, context.leiaOrgana, context.atst, context.tielnFighter, context.hanSolo]);
                context.player1.setDistributeHealingPromptState(new Map([
                    [context.leiaOrgana, 2],
                ]));

                // select target for damage since yoda is a force user. Must be another unit, so not the healed one
                expect(context.player1).toHaveEnabledPromptButton('Pass');
                expect(context.player1).toBeAbleToSelectExactly([context.atst, context.tielnFighter, context.hanSolo, context.yoda]);
                context.player1.clickCard(context.atst);

                // check board state
                expect(context.leiaOrgana.damage).toBe(0);
                expect(context.atst.damage).toBe(2);
                expect(context.player2).toBeActivePlayer();
            });

            it('should perform heal from one unit without damage and not deal damage to another unit', function () {
                const { context } = contextRef;

                context.player1.clickCard(context.itBindsAllThings);

                // select card to give healing
                expect(context.player1).toBeAbleToSelectExactly([context.yoda, context.leiaOrgana, context.atst, context.tielnFighter, context.hanSolo]);
                context.player1.setDistributeHealingPromptState(new Map([
                    [context.yoda, 3],
                ]));

                // check board state
                expect(context.player2).toBeActivePlayer();
            });
        });

        it('It Binds All Things should not deal damage if no unit is chosen to heal', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hand: ['it-binds-all-things'],
                    groundArena: [{ card: 'yoda#old-master', damage: 2 }]
                },
                player2: {
                    groundArena: ['atst']
                }
            });

            const { context } = contextRef;

            context.player1.clickCard(context.itBindsAllThings);
            context.player1.setDistributeHealingPromptState(new Map());

            expect(context.player2).toBeActivePlayer();
            expect(context.yoda.damage).toBe(2);
            expect(context.atst.damage).toBe(0);
        });

        it('It Binds All Things should not deal damage if the healed unit is the only unit in play', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hand: ['it-binds-all-things'],
                    groundArena: [{ card: 'yoda#old-master', damage: 2 }]
                }
            });

            const { context } = contextRef;

            context.player1.clickCard(context.itBindsAllThings);
            context.player1.setDistributeHealingPromptState(new Map([
                [context.yoda, 2],
            ]));

            expect(context.player2).toBeActivePlayer();
            expect(context.yoda.damage).toBe(0);
        });

        describe('It binds all thing\'s ability, when no force user is present', function() {
            beforeEach(function () {
                return contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        hand: ['it-binds-all-things'],
                        groundArena: [{ card: 'moisture-farmer', damage: 3 }]
                    },
                    player2: {
                        groundArena: ['consular-security-force', 'yoda#old-master']
                    }
                });
            });

            it('should only heal a unit', function () {
                const { context } = contextRef;

                context.player1.clickCard(context.itBindsAllThings);
                expect(context.player1).toBeAbleToSelectExactly([context.moistureFarmer, context.consularSecurityForce, context.yoda]);
                context.player1.setDistributeHealingPromptState(new Map([
                    [context.moistureFarmer, 3],
                ]));

                expect(context.player2).toBeActivePlayer();
                expect(context.moistureFarmer.damage).toBe(0);
            });
        });

        it('It Binds All Things should have no effect if there are no units in play', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hand: ['it-binds-all-things']
                }
            });

            const { context } = contextRef;

            context.player1.clickCard(context.itBindsAllThings);
            expect(context.player1).toHavePrompt('Playing It Binds All Things will have no effect. Are you sure you want to play it?');
            context.player1.clickPrompt('Play anyway');

            expect(context.player2).toBeActivePlayer();
            expect(context.itBindsAllThings).toBeInZone('discard');
        });
    });
});

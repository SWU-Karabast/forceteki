describe('Kylo Ren\'s Helmet, Reforged', function() {
    integration(function(contextRef) {
        it('can be played from hand on any non-Vehicle unit and gives +0/+2', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hand: ['kylo-rens-helmet#reforged'],
                    groundArena: ['wampa'],
                    spaceArena: ['awing']
                },
                player2: {
                    groundArena: ['battlefield-marine']
                }
            });

            const { context } = contextRef;

            context.player1.clickCard(context.kyloRensHelmet);

            expect(context.player1).toBeAbleToSelectExactly([context.wampa, context.battlefieldMarine]);
            context.player1.clickCard(context.wampa);

            expect(context.kyloRensHelmet).toBeAttachedTo(context.wampa);
            expect(context.wampa.getPower()).toBe(4);
            expect(context.wampa.getHp()).toBe(7);
            expect(context.player1.exhaustedResourceCount).toBe(1);
            expect(context.player2).toBeActivePlayer();
        });

        it('can be played from discard on a friendly unit named Kylo Ren, paying its cost', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    discard: ['kylo-rens-helmet#reforged'],
                    groundArena: ['kylo-ren#relentless', 'wampa']
                }
            });

            const { context } = contextRef;

            context.player1.clickCard(context.kyloRensHelmet);

            expect(context.player1).toBeAbleToSelectExactly([context.kyloRen]);
            context.player1.clickCard(context.kyloRen);

            expect(context.kyloRensHelmet).toBeAttachedTo(context.kyloRen);
            expect(context.kyloRen.getPower()).toBe(5);
            expect(context.kyloRen.getHp()).toBe(7);
            expect(context.player1.exhaustedResourceCount).toBe(1);
            expect(context.player2).toBeActivePlayer();
        });

        it('can be played from discard on an enemy unit named Kylo Ren', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    discard: ['kylo-rens-helmet#reforged'],
                    groundArena: ['kylo-ren#relentless', 'wampa']
                },
                player2: {
                    groundArena: ['kylo-ren#killing-the-past']
                }
            });

            const { context } = contextRef;
            const friendlyKylo = context.player1.findCardByName('kylo-ren#relentless');
            const enemyKylo = context.player2.findCardByName('kylo-ren#killing-the-past');

            context.player1.clickCard(context.kyloRensHelmet);

            expect(context.player1).toBeAbleToSelectExactly([friendlyKylo, enemyKylo]);
            context.player1.clickCard(enemyKylo);

            expect(context.kyloRensHelmet).toBeAttachedTo(enemyKylo);
            expect(enemyKylo.getPower()).toBe(6);
            expect(enemyKylo.getHp()).toBe(9);
            expect(context.player1.exhaustedResourceCount).toBe(1);
            expect(context.player2).toBeActivePlayer();
        });

        it('can be played from discard on a deployed leader unit named Kylo Ren', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    leader: { card: 'kylo-ren#were-not-done-yet', deployed: true },
                    discard: ['kylo-rens-helmet#reforged']
                }
            });

            const { context } = contextRef;

            context.player1.clickCard(context.kyloRensHelmet);

            expect(context.player1).toBeAbleToSelectExactly([context.kyloRen]);
            context.player1.clickCard(context.kyloRen);

            expect(context.kyloRensHelmet).toBeAttachedTo(context.kyloRen);
            expect(context.kyloRen.getPower()).toBe(5);
            expect(context.kyloRen.getHp()).toBe(7);
            expect(context.player1.exhaustedResourceCount).toBe(1);
            expect(context.player2).toBeActivePlayer();
        });

        it('cannot be played from discard if there is no unit named Kylo Ren in play', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    discard: ['kylo-rens-helmet#reforged'],
                    groundArena: ['wampa']
                }
            });

            const { context } = contextRef;

            expect(context.kyloRensHelmet).not.toHaveAvailableActionWhenClickedBy(context.player1);
            expect(context.kyloRensHelmet).toBeInZone('discard');
            expect(context.player1).toBeActivePlayer();
        });

        it('cannot be played from the owner\'s discard pile by the opponent', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    discard: ['kylo-rens-helmet#reforged']
                },
                player2: {
                    groundArena: ['kylo-ren#killing-the-past'],
                    hasInitiative: true
                }
            });

            const { context } = contextRef;

            expect(context.kyloRensHelmet).not.toHaveAvailableActionWhenClickedBy(context.player2);
            expect(context.kyloRensHelmet).toBeInZone('discard', context.player1);
            expect(context.player2).toBeActivePlayer();
        });

        it('cannot be played from the resource zone', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    resources: ['kylo-rens-helmet#reforged'],
                    groundArena: ['kylo-ren#relentless']
                }
            });

            const { context } = contextRef;
            const helmetInResources = context.player1.findCardByName('kylo-rens-helmet#reforged', 'resource');

            expect(helmetInResources).not.toHaveAvailableActionWhenClickedBy(context.player1);
            expect(helmetInResources).toBeInZone('resource', context.player1);
            expect(context.player1).toBeActivePlayer();
        });

        it('cannot be played from discard if its cost cannot be paid', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    discard: ['kylo-rens-helmet#reforged'],
                    groundArena: ['kylo-ren#relentless'],
                    resources: 0
                }
            });

            const { context } = contextRef;

            expect(context.kyloRensHelmet).not.toHaveAvailableActionWhenClickedBy(context.player1);
            expect(context.kyloRensHelmet).toBeInZone('discard');
            expect(context.player1).toBeActivePlayer();
        });
    });
});

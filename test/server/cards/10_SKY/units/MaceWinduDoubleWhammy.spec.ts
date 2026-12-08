describe('Mace Windu, Double Whammy', function() {
    integration(function(contextRef) {
        it('should double his power when attacking a unit', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    groundArena: ['mace-windu#double-whammy']
                },
                player2: {
                    groundArena: ['wampa']
                }
            });

            const { context } = contextRef;

            expect(context.maceWindu.getPower()).toBe(4);

            context.player1.clickCard(context.maceWindu);
            context.player1.clickCard(context.wampa);

            // power is doubled to 8 for the attack: wampa (5 hp) is defeated, excess 3 damage goes to the base via Overwhelm
            expect(context.wampa).toBeInZone('discard');
            expect(context.p2Base.damage).toBe(3);

            // after the attack, power returns to 4
            expect(context.maceWindu.getPower()).toBe(4);
        });

        it('should not double his power when attacking a base', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    groundArena: ['mace-windu#double-whammy']
                }
            });

            const { context } = contextRef;

            context.player1.clickCard(context.maceWindu);
            context.player1.clickCard(context.p2Base);

            // no doubling: only 4 damage to base
            expect(context.p2Base.damage).toBe(4);
        });

        it('doubled power should account for power modifiers on him (upgrades, Raid and lasting effects)', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    base: { card: 'kestro-city', upgrades: ['verdant-fortress'] }, // friendly units gain Raid 1
                    hand: ['surprise-strike'],
                    groundArena: [{ card: 'mace-windu#double-whammy', upgrades: ['experience', 'experience'] }]
                },
                player2: {
                    groundArena: ['atst']
                }
            });

            const { context } = contextRef;

            // 4 base + 2 from two Experience tokens = 6 power
            expect(context.maceWindu.getPower()).toBe(6);

            // attack with Surprise Strike: +3 lasting effect and +1 Raid apply for the attack, so doubling sees 10 power
            context.player1.clickCard(context.surpriseStrike);
            context.player1.clickCard(context.maceWindu);
            context.player1.clickCard(context.atst);

            // attack with 20 total power: AT-ST (7 hp) is defeated, 13 excess damage goes to the base
            expect(context.atst).toBeInZone('discard');
            expect(context.p2Base.damage).toBe(13);

            expect(context.maceWindu.getPower()).toBe(6);
        });
    });
});

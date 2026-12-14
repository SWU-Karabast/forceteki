describe('Mace Windu, Double Whammy', function() {
    integration(function(contextRef) {
        const doublePowerTitle = 'Double his power for this attack';
        const holocronBuffTitle = 'Deal 2 damage to a friendly unit. If you do, this unit gets +2/+0 for this attack';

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

        it('doubled power should include a buff from another on-attack ability that resolves first (choose holocron first)', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    groundArena: [
                        { card: 'mace-windu#double-whammy', upgrades: ['sith-holocron'] },
                        'battlefield-marine'
                    ]
                },
                player2: {
                    groundArena: ['wampa']
                }
            });

            const { context } = contextRef;

            context.player1.clickCard(context.maceWindu);
            context.player1.clickCard(context.wampa);

            // both on-attack triggers are offered: the doubling and Sith Holocron's optional +2/+0
            expect(context.player1).toHaveExactTriggerResolutionPrompt([
                doublePowerTitle,
                { title: holocronBuffTitle, optional: true },
            ]);

            // resolve the holocron buff first: deal 2 to a friendly unit, power goes to 7 (5 with the +1/+0 upgrade)
            context.player1.clickTrigger(holocronBuffTitle);
            context.player1.clickCard(context.battlefieldMarine);

            // Mace's mandatory doubling trigger then resolves automatically, seeing the buffed power: 7 -> 14

            // attack with 14 total power: wampa (5 hp) is defeated, excess 9 damage goes to the base via Overwhelm
            expect(context.wampa).toBeInZone('discard');
            expect(context.p2Base.damage).toBe(9);

            // after the attack, power returns to 5
            expect(context.maceWindu.getPower()).toBe(5);
        });

        it('doubled power should not include a buff from another on-attack ability that resolves after it (choose Mace first)', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    groundArena: [
                        { card: 'mace-windu#double-whammy', upgrades: ['sith-holocron'] },
                        'battlefield-marine'
                    ]
                },
                player2: {
                    groundArena: ['wampa']
                }
            });

            const { context } = contextRef;

            context.player1.clickCard(context.maceWindu);
            context.player1.clickCard(context.wampa);

            // resolve the doubling first: power goes 5 -> 10
            context.player1.clickTrigger(doublePowerTitle);

            // the remaining optional holocron trigger offers its targets directly: opting in deals 2 to a friendly unit, power goes to 12
            context.player1.clickCard(context.battlefieldMarine);

            // attack with 12 total power: wampa (5 hp) is defeated, excess 7 damage goes to the base via Overwhelm
            expect(context.wampa).toBeInZone('discard');
            expect(context.p2Base.damage).toBe(7);

            // after the attack, power returns to 5
            expect(context.maceWindu.getPower()).toBe(5);
        });
    });
});

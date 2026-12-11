describe('Kylo Ren, Force Majeure', function() {
    integration(function(contextRef) {
        const promptAbility = 'Attack with a unit. For this attack, it deals combat damage equal to its remaining HP instead of its power';

        describe('leader action', function() {
            it('attacks with a unit dealing combat damage equal to its remaining HP instead of its power', async function() {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: 'kylo-ren#force-majeure',
                        groundArena: ['wampa']
                    },
                    player2: {
                        groundArena: ['battlefield-marine']
                    }
                });

                const { context } = contextRef;

                context.player1.clickCard(context.kyloRen);
                context.player1.clickPrompt(promptAbility);
                expect(context.player1).toBeAbleToSelectExactly([context.wampa]);
                context.player1.clickCard(context.wampa);
                expect(context.player1).toBeAbleToSelectExactly([context.p2Base, context.battlefieldMarine]);
                context.player1.clickCard(context.p2Base);

                // Wampa deals 5 damage (remaining HP) instead of 4 (power)
                expect(context.p2Base.damage).toBe(5);
                expect(context.wampa.exhausted).toBeTrue();
                expect(context.kyloRen.exhausted).toBeTrue();
                expect(context.player1.exhaustedResourceCount).toBe(1);
                expect(context.player2).toBeActivePlayer();
            });

            it('deals less damage than power when the attacking unit is damaged (remaining HP below power)', async function() {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: 'kylo-ren#force-majeure',
                        groundArena: [{ card: 'wampa', damage: 2 }]
                    },
                    player2: {
                        groundArena: ['battlefield-marine']
                    }
                });

                const { context } = contextRef;

                context.player1.clickCard(context.kyloRen);
                context.player1.clickPrompt(promptAbility);
                context.player1.clickCard(context.wampa);
                context.player1.clickCard(context.battlefieldMarine);

                // Wampa deals only 3 damage (5 HP - 2 damage) instead of 4 power — still enough to defeat the marine,
                // which deals 3 combat damage back simultaneously, also defeating the 5-HP wampa at 5 total damage
                expect(context.battlefieldMarine).toBeInZone('discard');
                expect(context.wampa).toBeInZone('discard');
                expect(context.kyloRen.exhausted).toBeTrue();
                expect(context.player2).toBeActivePlayer();
            });

            it('evaluates remaining HP at damage resolution when the defender deals damage first (The Stranger interaction)', async function() {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: 'kylo-ren#force-majeure',
                        groundArena: ['the-stranger#no-survivors']
                    },
                    player2: {
                        groundArena: ['wampa']
                    }
                });

                const { context } = contextRef;

                context.player1.clickCard(context.kyloRen);
                context.player1.clickPrompt(promptAbility);
                context.player1.clickCard(context.theStranger);
                context.player1.clickCard(context.wampa);

                // The Stranger's own ability: choose to have the defender deal damage first
                expect(context.player1).toHavePrompt('Choose how damage is dealt for this attack');
                context.player1.clickPrompt('Defender deals damage first');

                // Wampa (4 power) hits The Stranger first, dropping it to 3 remaining HP.
                // The Stranger then deals 3 damage (remaining HP at resolution time) — not its 1 power,
                // not its 7 HP at declaration, and not its Grit-boosted 5 power.
                expect(context.wampa.damage).toBe(3);
                expect(context.theStranger.damage).toBe(4);
                expect(context.player2).toBeActivePlayer();
            });
        });

        describe('deployed leader', function() {
            it('can have a friendly attacking unit deal combat damage equal to its remaining HP', async function() {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: { card: 'kylo-ren#force-majeure', deployed: true },
                        groundArena: ['wampa']
                    },
                });

                const { context } = contextRef;

                context.player1.clickCard(context.wampa);
                context.player1.clickCard(context.p2Base);

                expect(context.player1).toHavePassAbilityPrompt('Have Wampa deal combat damage equal to its remaining HP instead of its power');
                context.player1.clickPrompt('Trigger');

                expect(context.p2Base.damage).toBe(5);
                expect(context.player2).toBeActivePlayer();
            });

            it('deals damage equal to power when the ability is passed', async function() {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: { card: 'kylo-ren#force-majeure', deployed: true },
                        groundArena: ['wampa']
                    },
                });

                const { context } = contextRef;

                context.player1.clickCard(context.wampa);
                context.player1.clickCard(context.p2Base);
                context.player1.clickPrompt('Pass');

                expect(context.p2Base.damage).toBe(4);
                expect(context.player2).toBeActivePlayer();
            });

            it('triggers when Kylo Ren himself attacks', async function() {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: { card: 'kylo-ren#force-majeure', deployed: true }
                    }
                });

                const { context } = contextRef;

                context.player1.clickCard(context.kyloRen);
                context.player1.clickCard(context.p2Base);

                expect(context.player1).toHavePassAbilityPrompt('Have Kylo Ren deal combat damage equal to its remaining HP instead of its power');
                context.player1.clickPrompt('Trigger');

                // Kylo Ren deals 7 damage (remaining HP) instead of 3 (power)
                expect(context.p2Base.damage).toBe(7);
                expect(context.player2).toBeActivePlayer();
            });

            it('does not trigger when an enemy unit attacks', async function() {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: { card: 'kylo-ren#force-majeure', deployed: true }
                    },
                    player2: {
                        groundArena: ['wampa']
                    }
                });

                const { context } = contextRef;

                context.player1.passAction();
                context.player2.clickCard(context.wampa);
                context.player2.clickCard(context.p1Base);

                // Wampa deals its power, no trigger prompt
                expect(context.p1Base.damage).toBe(4);
                expect(context.player1).toBeActivePlayer();
            });

            it('is offered in the same trigger window as the attacking unit\'s On Attack ability', async function() {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: { card: 'kylo-ren#force-majeure', deployed: true },
                        groundArena: [{ card: 'rey#keeping-the-past', damage: 4 }]
                    }
                });

                const { context } = contextRef;

                context.player1.clickCard(context.rey);
                context.player1.clickCard(context.p2Base);

                // Both abilities trigger on attack declaration, so the player chooses resolution order
                expect(context.player1).toHaveExactTriggerResolutionPrompt([
                    { title: 'Have Rey deal combat damage equal to its remaining HP instead of its power', optional: true, source: context.kyloRen },
                    { title: 'You may heal 2 damage from a unit. If it\'s a non-Heroism unit, give a Shield token to it', optional: true, source: context.rey }
                ]);

                // Rey heals herself first, raising her remaining HP before combat damage is calculated
                context.player1.clickTrigger('You may heal 2 damage from a unit. If it\'s a non-Heroism unit, give a Shield token to it');
                expect(context.player1).toBeAbleToSelectExactly([context.rey, context.kyloRen]);
                context.player1.clickCard(context.rey);

                context.player1.clickTrigger('Have Rey deal combat damage equal to its remaining HP instead of its power');

                // Rey deals 5 damage (remaining HP after healing) instead of 4 (power) or 3 (remaining HP before healing)
                expect(context.rey.damage).toBe(2);
                expect(context.p2Base.damage).toBe(5);
                expect(context.player2).toBeActivePlayer();
            });

            it('does not trigger when a friendly unit is defending', async function() {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: { card: 'kylo-ren#force-majeure', deployed: true },
                        groundArena: [{ card: 'wampa', damage: 2 }]
                    },
                    player2: {
                        groundArena: ['battlefield-marine'],
                        hasInitiative: true
                    }
                });

                const { context } = contextRef;

                context.player2.clickCard(context.battlefieldMarine);
                context.player2.clickCard(context.wampa);

                // Wampa is defending, not attacking — no trigger prompt, it deals its power back
                expect(context.battlefieldMarine).toBeInZone('discard');
                expect(context.wampa).toBeInZone('discard');
                expect(context.player1).toBeActivePlayer();
            });
        });
    });
});

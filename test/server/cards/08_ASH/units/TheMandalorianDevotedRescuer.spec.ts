describe('The Mandalorian, Devoted Rescuer', function () {
    integration(function (contextRef) {
        describe('ability', function () {
            it('should defeat a shield on The Mandalorian to prevent combat damage to another friendly unit (unit is defender)', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        groundArena: [{ card: 'the-mandalorian#devoted-rescuer', upgrades: ['shield'] }, 'battlefield-marine'],
                    },
                    player2: {
                        groundArena: ['wampa'],
                        hasInitiative: true
                    }
                });

                const { context } = contextRef;

                context.player2.clickCard(context.wampa);
                context.player2.clickCard(context.battlefieldMarine);

                expect(context.player1).toHavePassAbilityPrompt('Defeat a Shield attached to The Mandalorian to prevent all damage to Battlefield Marine');
                context.player1.clickPrompt('Trigger');

                // Shield is auto-selected and defeated — no card selection prompt shown
                const [shield] = context.player1.findCardsByName('shield');
                expect(shield).toBeInZone('outsideTheGame');
                expect(context.battlefieldMarine.damage).toBe(0);
                expect(context.theMandalorian.damage).toBe(0);
                expect(context.wampa.damage).toBe(3); // combat damage still dealt back to attacker

                // The log names the protected unit, not The Mandalorian
                expect(context.getChatLogs(5)).toContain('player1 uses The Mandalorian to prevent all damage to Battlefield Marine');

                // Wampa has Overwhelm, but fully preventing the damage means the defender is not
                // defeated — no excess damage is dealt to the base (CR 7.5.7.C)
                expect(context.p1Base.damage).toBe(0);
            });

            it('should defeat a shield on The Mandalorian to prevent combat damage to another friendly unit (unit is attacker)', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        groundArena: [{ card: 'the-mandalorian#devoted-rescuer', upgrades: ['shield'] }, 'battlefield-marine'],
                    },
                    player2: {
                        groundArena: ['wampa']
                    }
                });

                const { context } = contextRef;

                context.player1.clickCard(context.battlefieldMarine);
                context.player1.clickCard(context.wampa);

                expect(context.player1).toHavePassAbilityPrompt('Defeat a Shield attached to The Mandalorian to prevent all damage to Battlefield Marine');
                context.player1.clickPrompt('Trigger');

                // Shield is auto-selected and defeated — no card selection prompt shown
                const [shield] = context.player1.findCardsByName('shield');
                expect(shield).toBeInZone('outsideTheGame');
                expect(context.battlefieldMarine.damage).toBe(0);
                expect(context.wampa.damage).toBe(3);
            });

            it('should defeat a shield to prevent event damage to another friendly unit', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        groundArena: [{ card: 'the-mandalorian#devoted-rescuer', upgrades: ['shield'] }, 'battlefield-marine'],
                    },
                    player2: {
                        hand: ['open-fire'],
                        groundArena: ['wampa'],
                        hasInitiative: true
                    }
                });

                const { context } = contextRef;

                context.player2.clickCard(context.openFire);
                context.player2.clickCard(context.battlefieldMarine);

                expect(context.player1).toHavePassAbilityPrompt('Defeat a Shield attached to The Mandalorian to prevent all damage to Battlefield Marine');
                context.player1.clickPrompt('Trigger');

                // Shield is auto-selected and defeated — no card selection prompt shown
                const [shield] = context.player1.findCardsByName('shield');
                expect(shield).toBeInZone('outsideTheGame');
                expect(context.battlefieldMarine.damage).toBe(0);
                expect(context.player1).toBeActivePlayer();
            });

            it('should allow passing — unit then takes full damage', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        groundArena: [{ card: 'the-mandalorian#devoted-rescuer', upgrades: ['shield'] }, 'battlefield-marine'],
                    },
                    player2: {
                        hand: ['open-fire'],
                        groundArena: ['wampa'],
                        hasInitiative: true
                    }
                });

                const { context } = contextRef;

                context.player2.clickCard(context.openFire);
                context.player2.clickCard(context.battlefieldMarine);

                context.player1.clickPrompt('Pass');

                expect(context.battlefieldMarine).toBeInZone('discard');
                expect(context.theMandalorian).toHaveExactUpgradeNames(['shield']); // shield not spent
            });

            it('should not trigger when The Mandalorian himself is attacked — his own shield handles it', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        groundArena: [{ card: 'the-mandalorian#devoted-rescuer', upgrades: ['shield'] }],
                    },
                    player2: {
                        hand: ['open-fire'],
                        groundArena: ['wampa'],
                        hasInitiative: true
                    }
                });

                const { context } = contextRef;

                context.player2.clickCard(context.openFire);
                context.player2.clickCard(context.theMandalorian);

                // Shield fires automatically (not optional) — no prompt shown
                // Mando's own ability does NOT trigger (shouldCardHaveDamageModification false for self)
                const [shield] = context.player1.findCardsByName('shield');
                expect(shield).toBeInZone('outsideTheGame');
                expect(context.theMandalorian.damage).toBe(0);
                expect(context.player1).toBeActivePlayer(); // player2 used their action
            });

            it('should not trigger when another unit has a shield', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        groundArena: ['the-mandalorian#devoted-rescuer', 'wampa', { card: 'pyke-sentinel', upgrades: ['shield'] }],
                    },
                    player2: {
                        hand: ['open-fire'],
                        hasInitiative: true
                    }
                });

                const { context } = contextRef;

                context.player2.clickCard(context.openFire);
                context.player2.clickCard(context.wampa);

                expect(context.player1).toBeActivePlayer(); // player2 used their action

                // Deal damage to a friendly unit while Mando doesnt have a shield but another friendly unit does
                expect(context.wampa.damage).toBe(4);
            });

            it('should not trigger when The Mandalorian has no shield', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        groundArena: ['the-mandalorian#devoted-rescuer', 'battlefield-marine'],
                    },
                    player2: {
                        hand: ['open-fire'],
                        groundArena: ['wampa'],
                        hasInitiative: true
                    }
                });

                const { context } = contextRef;

                context.player2.clickCard(context.openFire);
                context.player2.clickCard(context.battlefieldMarine);

                // No valid shield to defeat — ability does not prompt
                expect(context.battlefieldMarine).toBeInZone('discard');
                expect(context.player1).toBeActivePlayer(); // player2 used their action
            });

            it('should auto-remove one shield when The Mandalorian has multiple shields', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        groundArena: [{ card: 'the-mandalorian#devoted-rescuer', upgrades: ['shield', 'shield'] }, 'battlefield-marine'],
                    },
                    player2: {
                        hand: ['open-fire'],
                        groundArena: ['wampa'],
                        hasInitiative: true
                    }
                });

                const { context } = contextRef;

                context.player2.clickCard(context.openFire);
                context.player2.clickCard(context.battlefieldMarine);

                context.player1.clickPrompt('Trigger');

                // Shield is auto-selected — no card selection prompt shown
                expect(context.theMandalorian).toHaveExactUpgradeNames(['shield']); // exactly one shield remains
                expect(context.battlefieldMarine.damage).toBe(0);
            });

            it('should prefer the highPriorityRemoval (Jetpack) shield when auto-selecting', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        hand: ['jetpack'],
                        groundArena: [{ card: 'the-mandalorian#devoted-rescuer', upgrades: ['shield'] }, 'battlefield-marine'],
                    },
                    player2: {
                        hand: ['open-fire'],
                        groundArena: ['wampa']
                    }
                });

                const { context } = contextRef;

                // Player1 plays Jetpack on Mando — this immediately creates a highPriorityRemoval shield
                context.player1.clickCard(context.jetpack);
                context.player1.clickCard(context.theMandalorian);

                context.player2.clickCard(context.openFire);
                context.player2.clickCard(context.battlefieldMarine);

                expect(context.player1).toHavePassAbilityPrompt('Defeat a Shield attached to The Mandalorian to prevent all damage to Battlefield Marine');
                context.player1.clickPrompt('Trigger');

                // The Jetpack shield (highPriorityRemoval) is auto-selected over the regular shield
                const shields = context.theMandalorian.upgrades.filter((s) => s.isShield());
                expect(shields.length).toBe(1);
                expect(shields[0].highPriorityRemoval).toBeFalse();
                expect(context.battlefieldMarine.damage).toBe(0);
            });

            it('should not trigger for base damage', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        groundArena: [{ card: 'the-mandalorian#devoted-rescuer', upgrades: ['shield'] }],
                    },
                    player2: {
                        groundArena: ['wampa'],
                        hasInitiative: true
                    }
                });

                const { context } = contextRef;

                context.player2.clickCard(context.wampa);
                context.player2.clickCard(context.p1Base);

                // Base is not a unit — ability does not trigger
                expect(context.p1Base.damage).toBe(4);
                expect(context.theMandalorian).toHaveExactUpgradeNames(['shield']); // shield untouched
                expect(context.player1).toBeActivePlayer(); // player2 used their action
            });

            it('should not trigger when an enemy unit is damaged', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        hand: ['open-fire'],
                        groundArena: [{ card: 'the-mandalorian#devoted-rescuer', upgrades: ['shield'] }],
                    },
                    player2: {
                        groundArena: ['wampa']
                    }
                });

                const { context } = contextRef;

                context.player1.clickCard(context.openFire);
                context.player1.clickCard(context.wampa);

                // Wampa is an enemy unit — ability does not trigger, shield untouched
                expect(context.theMandalorian).toHaveExactUpgradeNames(['shield']);
                expect(context.wampa.damage).toBe(4);
                expect(context.player2).toBeActivePlayer();
            });

            it('should only protect one unit when multiple friendly units in the same arena are damaged simultaneously', async function () {
                // Turbolaser Salvo deals damage to all units in the chosen arena simultaneously.
                // Mando's ability can only sacrifice one shield per use, so it should only protect
                // one unit — not all units in the arena.
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        groundArena: [
                            { card: 'the-mandalorian#devoted-rescuer', upgrades: ['shield'] },
                            'battlefield-marine',
                            'wampa'
                        ],
                    },
                    player2: {
                        hand: ['turbolaser-salvo'],
                        spaceArena: ['concord-dawn-interceptors'],
                        hasInitiative: true
                    }
                });

                const { context } = contextRef;

                // Concord Dawn Interceptors has power 1, so each ground unit takes 1 damage.
                context.player2.clickCard(context.turbolaserSalvo);
                context.player2.clickPrompt('Ground');
                context.player2.clickCard(context.concordDawnInterceptors);

                // Two distinct triggers fire: the Shield token's own damage-prevention for Mando,
                // and Mando's ability (one instance each for BFM and Wampa). Mando's two instances
                // share a static title and source, so they collapse into a single grouped entry.
                expect(context.player1).toHavePrompt('You have multiple triggers to resolve. Choose which to resolve first:');
                expect(context.player1).toHaveExactPromptButtons([
                    'Defeat Shield to prevent The Mandalorian from taking damage',
                    'Defeat a Shield attached to The Mandalorian to prevent all damage to a friendly unit',
                ]);

                // Resolve a single instance of Mando's grouped ability. With only one shield,
                // resolving one instance consumes it, so only one unit can be protected.
                context.player1.clickPrompt('Defeat a Shield attached to The Mandalorian to prevent all damage to a friendly unit');
                expect(context.player1).toHavePrompt('Resolve "Defeat a Shield attached to The Mandalorian to prevent all damage to a friendly unit"');
                context.player1.clickPrompt('Resolve next');
                context.player1.clickPrompt('Trigger');

                // With only one shield, resolving one instance consumes it protecting one unit; the
                // remaining instance can no longer prevent damage. Grouping means the protected unit is
                // engine-ordered rather than player-selected, so assert the invariant: exactly one of the
                // two damaged units is protected (0 damage) and the other takes its 1 damage.
                expect([context.battlefieldMarine.damage, context.wampa.damage].sort()).toEqual([0, 1]);
                expect(context.player1).toBeActivePlayer();
            });

            it('should protect two units when Mando has two shields and multiple friendly units are damaged simultaneously', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        groundArena: [
                            { card: 'the-mandalorian#devoted-rescuer', upgrades: ['shield', 'shield'] },
                            'battlefield-marine',
                            'wampa'
                        ],
                    },
                    player2: {
                        hand: ['turbolaser-salvo'],
                        spaceArena: ['concord-dawn-interceptors'],
                        hasInitiative: true
                    }
                });

                const { context } = contextRef;

                context.player2.clickCard(context.turbolaserSalvo);
                context.player2.clickPrompt('Ground');
                context.player2.clickCard(context.concordDawnInterceptors);

                // Two distinct triggers: the Shield token's own damage-prevention for Mando, and
                // Mando's ability (one instance each for BFM and Wampa) collapsed into a single
                // grouped entry.
                expect(context.player1).toHavePrompt('You have multiple triggers to resolve. Choose which to resolve first:');
                expect(context.player1).toHaveExactPromptButtons([
                    'Defeat Shield to prevent The Mandalorian from taking damage',
                    'Defeat a Shield attached to The Mandalorian to prevent all damage to a friendly unit',
                ]);

                // Resolve all instances of Mando's grouped ability. With two shields, both BFM and
                // Wampa are protected (one shield consumed for each per-instance trigger).
                context.player1.clickPrompt('Defeat a Shield attached to The Mandalorian to prevent all damage to a friendly unit');
                expect(context.player1).toHavePrompt('Resolve "Defeat a Shield attached to The Mandalorian to prevent all damage to a friendly unit"');
                context.player1.clickPrompt('Resolve all (2)');
                context.player1.clickPrompt('Trigger');
                context.player1.clickPrompt('Trigger');

                // Both shields consumed — Mando takes 1 damage, BFM and Wampa protected
                expect(context.battlefieldMarine.damage).toBe(0);
                expect(context.wampa.damage).toBe(0);
                expect(context.theMandalorian.damage).toBe(1);
                expect(context.player1).toBeActivePlayer();
            });

            it('should protect both The Mandalorian and the allied unit from distributed damage when resolving the Shield trigger first', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        hand: ['open-fire'],
                        groundArena: [
                            { card: 'the-mandalorian#devoted-rescuer', upgrades: ['shield', 'shield'] },
                            'battlefield-marine'
                        ],
                    },
                    player2: {
                        hand: ['ninth-sister#hulking-inquisitor'],
                        hasInitiative: true
                    }
                });

                const { context } = contextRef;

                context.player2.clickCard(context.ninthSister);
                context.player1.clickCard(context.openFire);

                context.player2.clickPrompt('Trigger');
                context.player2.setDistributeDamagePromptState(new Map([
                    [context.theMandalorian, 2],
                    [context.battlefieldMarine, 1],
                ]));


                expect(context.player1).toHavePrompt('You have multiple triggers to resolve. Choose which to resolve first:');
                expect(context.player1).toHaveExactPromptButtons([
                    'Defeat Shield to prevent The Mandalorian from taking damage',
                    'Defeat a Shield attached to The Mandalorian to prevent all damage to Battlefield Marine'
                ]);

                // Resolve the Shield token's prevention first — it defeats one shield to protect Mando. Mando's ability
                // must then auto-select the *other* shield (helper excludes shields already queued for defeat).
                context.player1.clickPrompt('Defeat Shield to prevent The Mandalorian from taking damage');
                context.player1.clickPrompt('Trigger');

                // Both shields consumed — Mando and BFM both protected
                expect(context.battlefieldMarine.damage).toBe(0);
                expect(context.theMandalorian.damage).toBe(0);
                expect(context.theMandalorian.isUpgraded()).toBeFalse(); // both shields consumed
                expect(context.player1).toBeActivePlayer();
            });

            it('should protect both The Mandalorian and the allied unit from distributed damage when resolving Mando\'s ability first', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        hand: ['open-fire'],
                        groundArena: [
                            { card: 'the-mandalorian#devoted-rescuer', upgrades: ['shield', 'shield'] },
                            'battlefield-marine'
                        ],
                    },
                    player2: {
                        hand: ['ninth-sister#hulking-inquisitor'],
                        hasInitiative: true
                    }
                });

                const { context } = contextRef;

                context.player2.clickCard(context.ninthSister);
                context.player1.clickCard(context.openFire);

                context.player2.clickPrompt('Trigger');
                context.player2.setDistributeDamagePromptState(new Map([
                    [context.theMandalorian, 2],
                    [context.battlefieldMarine, 1],
                ]));


                expect(context.player1).toHavePrompt('You have multiple triggers to resolve. Choose which to resolve first:');
                expect(context.player1).toHaveExactPromptButtons([
                    'Defeat Shield to prevent The Mandalorian from taking damage',
                    'Defeat a Shield attached to The Mandalorian to prevent all damage to Battlefield Marine'
                ]);

                context.player1.clickPrompt('Defeat a Shield attached to The Mandalorian to prevent all damage to Battlefield Marine');
                context.player1.clickPrompt('Trigger');

                // Identical end state to the shield-first order: both shields consumed, both units protected
                expect(context.battlefieldMarine.damage).toBe(0);
                expect(context.theMandalorian.damage).toBe(0);
                expect(context.theMandalorian.isUpgraded()).toBeFalse(); // both shields consumed
                expect(context.player1).toBeActivePlayer();
            });

            it('should protect The Mandalorian (BFM takes damage) when resolving the Shield trigger first with a single shield', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        hand: ['open-fire'],
                        groundArena: [
                            { card: 'the-mandalorian#devoted-rescuer', upgrades: ['shield'] },
                            'battlefield-marine'
                        ],
                    },
                    player2: {
                        hand: ['ninth-sister#hulking-inquisitor'],
                        hasInitiative: true
                    }
                });

                const { context } = contextRef;

                context.player2.clickCard(context.ninthSister);
                context.player1.clickCard(context.openFire);

                context.player2.clickPrompt('Trigger');
                context.player2.setDistributeDamagePromptState(new Map([
                    [context.theMandalorian, 2],
                    [context.battlefieldMarine, 1],
                ]));


                expect(context.player1).toHavePrompt('You have multiple triggers to resolve. Choose which to resolve first:');
                expect(context.player1).toHaveExactPromptButtons([
                    'Defeat Shield to prevent The Mandalorian from taking damage',
                    'Defeat a Shield attached to The Mandalorian to prevent all damage to Battlefield Marine'
                ]);

                // Resolve the Shield token first — it defeats the only shield to protect Mando. Mando's ability now has
                // no shield to defeat, so it is cleared and BFM takes its damage.
                context.player1.clickPrompt('Defeat Shield to prevent The Mandalorian from taking damage');

                expect(context.theMandalorian.damage).toBe(0); // Mando protected by the shield
                expect(context.battlefieldMarine.damage).toBe(1); // no shield left for Mando's ability
                expect(context.theMandalorian.isUpgraded()).toBeFalse(); // the single shield was consumed
                expect(context.player1).toBeActivePlayer();
            });

            it('should protect Battlefield Marine (Mando takes damage) when resolving Mando\'s ability first with a single shield', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        hand: ['open-fire'],
                        groundArena: [
                            { card: 'the-mandalorian#devoted-rescuer', upgrades: ['shield'] },
                            'battlefield-marine'
                        ],
                    },
                    player2: {
                        hand: ['ninth-sister#hulking-inquisitor'],
                        hasInitiative: true
                    }
                });

                const { context } = contextRef;

                context.player2.clickCard(context.ninthSister);
                context.player1.clickCard(context.openFire);

                context.player2.clickPrompt('Trigger');
                context.player2.setDistributeDamagePromptState(new Map([
                    [context.theMandalorian, 2],
                    [context.battlefieldMarine, 1],
                ]));


                expect(context.player1).toHavePrompt('You have multiple triggers to resolve. Choose which to resolve first:');
                expect(context.player1).toHaveExactPromptButtons([
                    'Defeat Shield to prevent The Mandalorian from taking damage',
                    'Defeat a Shield attached to The Mandalorian to prevent all damage to Battlefield Marine'
                ]);

                // Resolve Mando's ability first — it defeats the only shield to protect BFM. The Shield token trigger now
                // has no shield to defeat, so it is cleared and Mando takes its damage.
                context.player1.clickPrompt('Defeat a Shield attached to The Mandalorian to prevent all damage to Battlefield Marine');
                context.player1.clickPrompt('Trigger');

                expect(context.battlefieldMarine.damage).toBe(0); // BFM protected by Mando's ability
                expect(context.theMandalorian.damage).toBe(2); // no shield left to protect Mando
                expect(context.theMandalorian.isUpgraded()).toBeFalse(); // the single shield was consumed
                expect(context.player1).toBeActivePlayer();
            });

            it('should not prevent indirect damage even when shield is defeated — indirect damage bypasses prevention', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        groundArena: [{ card: 'the-mandalorian#devoted-rescuer', upgrades: ['shield'] }, 'battlefield-marine'],
                    },
                    player2: {
                        hand: ['torpedo-barrage'],
                        hasInitiative: true
                    }
                });

                const { context } = contextRef;

                context.player2.clickCard(context.torpedoBarrage);
                context.player2.clickPrompt('Deal indirect damage to opponent');

                // Distribute 3 to battlefield-marine (exactly its HP) and 2 to base
                context.player1.setDistributeIndirectDamagePromptState(new Map([
                    [context.battlefieldMarine, 3],
                    [context.p1Base, 2],
                ]));

                // Ability fires for the indirect damage to battlefield-marine but damage still goes through
                context.player1.clickPrompt('Trigger');

                // Shield is auto-selected and defeated — no card selection prompt shown
                const [shield] = context.player1.findCardsByName('shield');
                expect(shield).toBeInZone('outsideTheGame');
                expect(context.battlefieldMarine).toBeInZone('discard'); // indirect damage not prevented
                expect(context.p1Base.damage).toBe(2);
            });

            it('should not throw when another replacement effect defeats The Mandalorian first (Queen Amidala, sharing the Mandalorian trait from Foundling)', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        groundArena: [
                            { card: 'queen-amidala#championing-her-people', upgrades: ['foundling'] },
                            { card: 'the-mandalorian#devoted-rescuer', upgrades: ['shield'] }
                        ],
                    },
                    player2: {
                        groundArena: ['wampa'],
                        hasInitiative: true
                    }
                });

                const { context } = contextRef;

                context.player2.clickCard(context.wampa);
                context.player2.clickCard(context.queenAmidala);

                expect(context.player1).toHavePrompt('You have multiple triggers to resolve. Choose which to resolve first:');
                expect(context.player1).toHaveExactPromptButtons([
                    'Defeat a friendly unit that shares a trait with Queen Amidala to prevent all damage to her',
                    'Defeat a Shield attached to The Mandalorian to prevent all damage to Queen Amidala'
                ]);

                // Queen Amidala's ability defeats The Mandalorian: his own ability is checked again while he is in the discard pile
                context.player1.clickPrompt('Defeat a friendly unit that shares a trait with Queen Amidala to prevent all damage to her');
                context.player1.clickPrompt('Trigger');
                context.player1.clickCard(context.theMandalorian);

                expect(context.theMandalorian).toBeInZone('discard');
                expect(context.queenAmidala.damage).toBe(0);
                expect(context.player1).toBeActivePlayer();
            });
        });
    });
});

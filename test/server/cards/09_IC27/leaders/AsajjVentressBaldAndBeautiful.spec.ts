describe('Asajj Ventress, Bald and Beautiful', function () {
    integration(function (contextRef) {
        describe('Asajj\'s undeployed ability', function () {
            beforeEach(function () {
                return contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: 'asajj-ventress#bald-and-beautiful',
                        groundArena: ['sandtrooper-squad'],
                        resources: {
                            readyCount: 9,
                            exhaustedCount: 1
                        }
                    },
                    player2: {
                        groundArena: ['battlefield-marine', 'reinforcement-walker'],
                        resources: {
                            readyCount: 9,
                            exhaustedCount: 1
                        }
                    }
                });
            });

            it('should attack with a friendly unit (attacker survives) and ready a friendly exhausted resource', function () {
                const { context } = contextRef;

                context.player1.clickCard(context.asajjVentress);
                context.player1.clickPrompt('Attack with a unit. After completing this attack, if the attacker survived, you may ready a resource.');
                expect(context.player1).not.toHavePassAbilityButton();
                expect(context.player1).toBeAbleToSelectExactly([context.sandtrooperSquad]);
                context.player1.clickCard(context.sandtrooperSquad);

                expect(context.player1).toBeAbleToSelectExactly([context.battlefieldMarine, context.reinforcementWalker, context.p2Base]);
                context.player1.clickCard(context.battlefieldMarine);
                expect(context.sandtrooperSquad.exhausted).toBe(true);
                expect(context.sandtrooperSquad.damage).toBe(3);
                expect(context.player2.discard).toContain(context.battlefieldMarine);

                // ready a resource
                expect(context.player1).toHavePrompt('Choose a player to ready a resource');
                expect(context.player1).toHaveExactPromptButtons(['You', 'Opponent', 'Pass']);
                context.player1.clickPrompt('You');

                expect(context.player1.exhaustedResourceCount).toBe(0);
                expect(context.player2.exhaustedResourceCount).toBe(1);
                expect(context.player2).toBeActivePlayer();
                expect(context.asajjVentress.exhausted).toBeTrue();
            });

            it('should attack with a friendly unit (attacker survives) and ready an exhausted enemy resource', function () {
                const { context } = contextRef;

                context.player1.clickCard(context.asajjVentress);
                context.player1.clickPrompt('Attack with a unit. After completing this attack, if the attacker survived, you may ready a resource.');
                expect(context.player1).not.toHavePassAbilityButton();
                expect(context.player1).toBeAbleToSelectExactly([context.sandtrooperSquad]);
                context.player1.clickCard(context.sandtrooperSquad);

                expect(context.player1).toBeAbleToSelectExactly([context.battlefieldMarine, context.reinforcementWalker, context.p2Base]);
                context.player1.clickCard(context.battlefieldMarine);
                expect(context.sandtrooperSquad.exhausted).toBe(true);
                expect(context.sandtrooperSquad.damage).toBe(3);
                expect(context.player2.discard).toContain(context.battlefieldMarine);

                // ready a resource
                expect(context.player1).toHavePrompt('Choose a player to ready a resource');
                expect(context.player1).toHaveExactPromptButtons(['You', 'Opponent', 'Pass']);
                context.player1.clickPrompt('Opponent');

                expect(context.player1.exhaustedResourceCount).toBe(1);
                expect(context.player2.exhaustedResourceCount).toBe(0);
                expect(context.player2).toBeActivePlayer();
                expect(context.asajjVentress.exhausted).toBeTrue();
            });

            it('should attack with a friendly unit (attacker survives) and pass on readying an exhausted resource', function () {
                const { context } = contextRef;

                context.player1.clickCard(context.asajjVentress);
                context.player1.clickPrompt('Attack with a unit. After completing this attack, if the attacker survived, you may ready a resource.');
                expect(context.player1).not.toHavePassAbilityButton();
                expect(context.player1).toBeAbleToSelectExactly([context.sandtrooperSquad]);
                context.player1.clickCard(context.sandtrooperSquad);

                expect(context.player1).toBeAbleToSelectExactly([context.battlefieldMarine, context.reinforcementWalker, context.p2Base]);
                context.player1.clickCard(context.battlefieldMarine);
                expect(context.sandtrooperSquad.exhausted).toBe(true);
                expect(context.sandtrooperSquad.damage).toBe(3);
                expect(context.player2.discard).toContain(context.battlefieldMarine);

                // ready a resource
                expect(context.player1).toHavePrompt('Choose a player to ready a resource');
                expect(context.player1).toHavePassAbilityButton();
                context.player1.clickPrompt('Pass');

                expect(context.player1.exhaustedResourceCount).toBe(1);
                expect(context.player2).toBeActivePlayer();
                expect(context.asajjVentress.exhausted).toBeTrue();
            });

            it('should attack with a friendly unit (attacker dies) so no exhausted resource is readied', function () {
                const { context } = contextRef;

                context.player1.clickCard(context.asajjVentress);
                context.player1.clickPrompt('Attack with a unit. After completing this attack, if the attacker survived, you may ready a resource.');
                expect(context.player1).not.toHavePassAbilityButton();
                expect(context.player1).toBeAbleToSelectExactly([context.sandtrooperSquad]);
                context.player1.clickCard(context.sandtrooperSquad);

                expect(context.player1).toBeAbleToSelectExactly([context.battlefieldMarine, context.reinforcementWalker, context.p2Base]);
                context.player1.clickCard(context.reinforcementWalker);
                expect(context.player1.discard).toContain(context.sandtrooperSquad);
                expect(context.reinforcementWalker.damage).toBe(4);

                // not possible to ready a resource due to attacker getting defeated

                expect(context.player1.exhaustedResourceCount).toBe(1);
                expect(context.player2.exhaustedResourceCount).toBe(1);
                expect(context.player2).toBeActivePlayer();
                expect(context.asajjVentress.exhausted).toBeTrue();
            });
        });

        describe('Asajj\'s undeployed ability, when Asajj Ventress, Death From Above replaces the attacker', function () {
            const attackPrompt = 'Attack with a unit. After completing this attack, if the attacker survived, you may ready a resource.';

            it('should ready a resource if the new attacker survived', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: 'asajj-ventress#bald-and-beautiful',
                        hand: ['asajj-ventress#death-from-above'],
                        groundArena: ['battlefield-marine'],
                        resources: 8
                    }
                });

                const { context } = contextRef;

                // Attack the base with Battlefield Marine and replace it with Asajj Ventress, Death From Above
                context.player1.clickCard(context.asajjVentressBaldAndBeautiful);
                context.player1.clickPrompt(attackPrompt);
                context.player1.clickCard(context.battlefieldMarine);
                context.player1.clickCard(context.p2Base);
                context.player1.clickPrompt('Trigger');

                // Asajj replaced the attacker and dealt the combat damage
                expect(context.battlefieldMarine).toBeInZone('hand');
                expect(context.asajjVentressDeathFromAbove).toBeInZone('groundArena');
                expect(context.p2Base.damage).toBe(5);
                expect(context.player1.exhaustedResourceCount).toBe(5);

                // The attacker survived, so a resource may be readied
                expect(context.player1).toHavePrompt('Choose a player to ready a resource');
                expect(context.player1).toHaveExactPromptButtons(['You', 'Opponent', 'Pass']);
                context.player1.clickPrompt('You');

                // A resource was readied
                expect(context.player1.exhaustedResourceCount).toBe(4);
                expect(context.player2).toBeActivePlayer();
            });

            it('should not ready a resource if the new attacker was defeated', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: 'asajj-ventress#bald-and-beautiful',
                        hand: ['asajj-ventress#death-from-above'],
                        groundArena: ['asajj-ventress#death-from-above', 'battlefield-marine'],
                        resources: 8
                    }
                });

                const { context } = contextRef;
                const [inHand] = context.player1.findCardsByName('asajj-ventress#death-from-above', 'hand');
                const [inPlay] = context.player1.findCardsByName('asajj-ventress#death-from-above', 'groundArena');

                // Attack the base with Battlefield Marine and replace it with a second copy of Asajj
                context.player1.clickCard(context.asajjVentressBaldAndBeautiful);
                context.player1.clickPrompt(attackPrompt);
                context.player1.clickCard(context.battlefieldMarine);
                context.player1.clickCard(context.p2Base);
                context.player1.clickPrompt('Trigger');

                // Unique rule: defeat the copy that just became the attacker
                expect(context.player1).toHavePrompt('Choose which copy of Asajj Ventress, Death From Above to defeat');
                context.player1.clickCard(inHand);

                // The attack ended without a valid attacker, so no ready is offered
                expect(inHand).toBeInZone('discard');
                expect(inPlay).toBeInZone('groundArena');
                expect(context.battlefieldMarine).toBeInZone('hand');
                expect(context.p2Base.damage).toBe(0);
                expect(context.player1.exhaustedResourceCount).toBe(5);
                expect(context.player2).toBeActivePlayer();
            });
        });

        describe('Asajj\'s undeployed ability, when an ability may defeat the attacker after combat damage but before the resource is readied', function () {
            const attackPrompt = 'Attack with a unit. After completing this attack, if the attacker survived, you may ready a resource.';
            const weaknessPrompt = 'Give a Weakness token to this unit. If you do, create 1 Beast token';

            it('should ready a resource if the attacker survived the Weakness token', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: 'asajj-ventress#bald-and-beautiful',
                        groundArena: [{ card: 'the-great-progenitor#first-of-the-drengir', damage: 5 }],
                        resources: {
                            readyCount: 5,
                            exhaustedCount: 1
                        }
                    }
                });

                const { context } = contextRef;

                // Attack the base with The Great Progenitor
                context.player1.clickCard(context.asajjVentress);
                context.player1.clickPrompt(attackPrompt);
                context.player1.clickCard(context.theGreatProgenitor);
                context.player1.clickCard(context.p2Base);

                // Its when attack ends ability gives it a Weakness token, which it survives
                expect(context.player1).toHavePassAbilityPrompt(weaknessPrompt);
                context.player1.clickPrompt('Trigger');
                expect(context.theGreatProgenitor).toBeInZone('groundArena');
                expect(context.theGreatProgenitor).toHaveExactUpgradeNames(['weakness']);

                // The attacker survived, so a resource may be readied
                expect(context.player1).toHavePrompt('Choose a player to ready a resource');
                context.player1.clickPrompt('You');

                // A resource was readied
                expect(context.player1.exhaustedResourceCount).toBe(0);
                expect(context.player2).toBeActivePlayer();
            });

            it('should not ready a resource if the Weakness token defeated the attacker', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: 'asajj-ventress#bald-and-beautiful',
                        groundArena: [{ card: 'the-great-progenitor#first-of-the-drengir', damage: 6 }],
                        resources: {
                            readyCount: 5,
                            exhaustedCount: 1
                        }
                    }
                });

                const { context } = contextRef;

                // Attack the base with The Great Progenitor
                context.player1.clickCard(context.asajjVentress);
                context.player1.clickPrompt(attackPrompt);
                context.player1.clickCard(context.theGreatProgenitor);
                context.player1.clickCard(context.p2Base);

                // Its when attack ends ability gives it a Weakness token, defeating it before the attack is completed
                expect(context.player1).toHavePassAbilityPrompt(weaknessPrompt);
                context.player1.clickPrompt('Trigger');

                // No ready is offered since the attacker did not survive
                expect(context.theGreatProgenitor).toBeInZone('discard');
                expect(context.player1.exhaustedResourceCount).toBe(1);
                expect(context.player2).toBeActivePlayer();
            });
        });

        describe('Asajj\'s undeployed ability', function () {
            beforeEach(function () {
                return contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: 'asajj-ventress#bald-and-beautiful',
                        resources: {
                            readyCount: 9,
                            exhaustedCount: 1
                        }
                    },
                    player2: {
                        resources: {
                            readyCount: 9,
                            exhaustedCount: 1
                        }
                    },
                });
            });

            it('can be activated with no target', function () {
                const { context } = contextRef;

                context.player1.clickCard(context.asajjVentress);
                context.player1.clickPrompt('(No effect) Attack with a unit. After completing this attack, if the attacker survived, you may ready a resource.');
                context.player1.clickPrompt('Use it anyway');

                expect(context.player1.exhaustedResourceCount).toBe(1);
                expect(context.player2.exhaustedResourceCount).toBe(1);
                expect(context.player2).toBeActivePlayer();
                expect(context.asajjVentress.exhausted).toBeTrue();
            });
        });

        describe('Asajj\'s deployed ability', function () {
            beforeEach(function () {
                return contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: { card: 'asajj-ventress#bald-and-beautiful', deployed: true },
                        resources: {
                            readyCount: 9,
                            exhaustedCount: 1
                        }
                    },
                    player2: {
                        groundArena: ['imperial-armored-commando'],
                        resources: {
                            readyCount: 9,
                            exhaustedCount: 1
                        }
                    },
                });
            });

            it('should allow attacking base and ready a friendly exhausted resource', function () {
                const { context } = contextRef;

                context.player1.clickCard(context.asajjVentress);
                expect(context.player1).toBeAbleToSelectExactly([context.imperialArmoredCommando, context.p2Base]);
                context.player1.clickCard(context.p2Base);

                // ready a resource
                expect(context.player1).toHavePrompt('Choose a player to target for ability \'Ready a resource\'');
                expect(context.player1).toHaveExactPromptButtons(['You', 'Opponent', 'Pass']);
                context.player1.clickPrompt('You');

                expect(context.player1.exhaustedResourceCount).toBe(0);
                expect(context.player2.exhaustedResourceCount).toBe(1);
                expect(context.p2Base.damage).toBe(5);
                expect(context.player2).toBeActivePlayer();
                expect(context.asajjVentress.exhausted).toBeTrue();
            });

            it('should allow attacking a unit and ready an exhausted enemy resource', function () {
                const { context } = contextRef;

                context.player1.clickCard(context.asajjVentress);
                expect(context.player1).toBeAbleToSelectExactly([context.imperialArmoredCommando, context.p2Base]);
                context.player1.clickCard(context.imperialArmoredCommando);

                // ready a resource
                context.player1.clickPrompt('Saboteur: defeat all shields');
                expect(context.player1).toHavePrompt('Choose a player to target for ability \'Ready a resource\'');
                expect(context.player1).toHaveExactPromptButtons(['You', 'Opponent', 'Pass']);
                context.player1.clickPrompt('Opponent');

                expect(context.player1.exhaustedResourceCount).toBe(1);
                expect(context.player2.exhaustedResourceCount).toBe(0);
                expect(context.player2.discard).toContain(context.imperialArmoredCommando);
                expect(context.player2).toBeActivePlayer();
                expect(context.asajjVentress.exhausted).toBeTrue();
            });

            it('should allow attacking base and pass on readying a friendly exhausted resource', function () {
                const { context } = contextRef;

                context.player1.clickCard(context.asajjVentress);
                expect(context.player1).toBeAbleToSelectExactly([context.imperialArmoredCommando, context.p2Base]);
                context.player1.clickCard(context.p2Base);

                // ready a resource
                expect(context.player1).toHavePrompt('Choose a player to target for ability \'Ready a resource\'');
                expect(context.player1).toHaveExactPromptButtons(['You', 'Opponent', 'Pass']);
                context.player1.clickPrompt('Pass');

                expect(context.player1.exhaustedResourceCount).toBe(1);
                expect(context.player2.exhaustedResourceCount).toBe(1);
                expect(context.p2Base.damage).toBe(5);
                expect(context.player2).toBeActivePlayer();
                expect(context.asajjVentress.exhausted).toBeTrue();
            });
        });
    });
});

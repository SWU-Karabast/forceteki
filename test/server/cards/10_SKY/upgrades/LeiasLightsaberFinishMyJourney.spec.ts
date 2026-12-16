describe('Leia\'s Lightsaber, Finish My Journey', function() {
    integration(function(contextRef) {
        const prompt = 'If attached unit is Rey or Leia Organa, attack with her. She deals combat damage before the defending unit';

        describe('When played on Leia Organa or Rey', function() {
            beforeEach(async function() {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        hand: ['leias-lightsaber#finish-my-journey'],
                        groundArena: ['leia-organa#strong-in-the-force', 'rey#keeping-the-past']
                    },
                    player2: {
                        groundArena: ['wampa']
                    }
                });
            });

            it('should allow attacking with Leia Organa, dealing combat damage before the defender', function() {
                const { context } = contextRef;

                context.player1.clickCard(context.leiasLightsaber);
                context.player1.clickCard(context.leiaOrgana);
                expect(context.leiaOrgana).toHaveExactUpgradeNames(['leias-lightsaber#finish-my-journey']);

                // Trigger the ability and attack Wampa (4/5)
                expect(context.player1).toHavePassAbilityPrompt(prompt);
                context.player1.clickPrompt('Trigger');
                context.player1.clickCard(context.wampa);

                // Leia (3 + 2 = 5 power) defeats Wampa before it can deal damage back
                expect(context.wampa).toBeInZone('discard');
                expect(context.leiaOrgana.damage).toBe(0);
                expect(context.leiaOrgana.exhausted).toBeTrue();
            });

            it('should allow attacking with Rey, dealing combat damage before the defender', function() {
                const { context } = contextRef;

                context.player1.clickCard(context.leiasLightsaber);
                context.player1.clickCard(context.rey);
                expect(context.rey).toHaveExactUpgradeNames(['leias-lightsaber#finish-my-journey']);

                expect(context.player1).toHavePassAbilityPrompt(prompt);
                context.player1.clickPrompt('Trigger');
                context.player1.clickCard(context.wampa);

                // Rey's On Attack heal trigger fires; pass on it
                context.player1.clickPrompt('Pass');

                expect(context.rey.exhausted).toBeTrue();
            });

            it('should allow the player to pass on the attack', function() {
                const { context } = contextRef;

                context.player1.clickCard(context.leiasLightsaber);
                context.player1.clickCard(context.leiaOrgana);

                expect(context.player1).toHavePassAbilityPrompt(prompt);
                context.player1.clickPrompt('Pass');

                expect(context.leiaOrgana.exhausted).toBeFalse();
                expect(context.wampa.damage).toBe(0);
                expect(context.p2Base.damage).toBe(0);
            });
        });

        it('should not offer an attack when attached to a unit that is not Rey or Leia Organa', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hand: ['leias-lightsaber#finish-my-journey'],
                    groundArena: ['battlefield-marine']
                },
                player2: {
                    groundArena: ['wampa']
                }
            });

            const { context } = contextRef;

            context.player1.clickCard(context.leiasLightsaber);
            context.player1.clickCard(context.battlefieldMarine);
            expect(context.battlefieldMarine).toHaveExactUpgradeNames(['leias-lightsaber#finish-my-journey']);

            expect(context.player1).not.toHavePassAbilityPrompt(prompt);
            expect(context.player2).toBeActivePlayer();
        });

        it('should not be attachable to a Vehicle unit', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hand: ['leias-lightsaber#finish-my-journey'],
                    groundArena: ['leia-organa#strong-in-the-force', 'atst']
                }
            });

            const { context } = contextRef;

            context.player1.clickCard(context.leiasLightsaber);
            expect(context.player1).toBeAbleToSelectExactly([context.leiaOrgana]);
            context.player1.clickCard(context.leiaOrgana);
            expect(context.leiaOrgana).toHaveExactUpgradeNames(['leias-lightsaber#finish-my-journey']);
        });

        it('should not attack when attached to an enemy Rey unit', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hand: ['leias-lightsaber#finish-my-journey'],
                    groundArena: ['battlefield-marine']
                },
                player2: {
                    groundArena: ['rey#keeping-the-past', 'wampa']
                }
            });

            const { context } = contextRef;

            context.player1.clickCard(context.leiasLightsaber);
            context.player1.clickCard(context.rey);
            expect(context.rey).toHaveExactUpgradeNames(['leias-lightsaber#finish-my-journey']);

            // The attack is illegal with an enemy unit, so no prompt and no attack
            expect(context.player2).toBeActivePlayer();
        });

        it('should allow attacking when attached to a deployed leader unit named Leia Organa', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hand: ['leias-lightsaber#finish-my-journey'],
                    leader: { card: 'leia-organa#alliance-general', deployed: true }
                },
                player2: {
                    groundArena: ['wampa']
                }
            });

            const { context } = contextRef;

            context.player1.clickCard(context.leiasLightsaber);
            context.player1.clickCard(context.leiaOrgana);
            expect(context.leiaOrgana).toHaveExactUpgradeNames(['leias-lightsaber#finish-my-journey']);

            expect(context.player1).toHavePassAbilityPrompt(prompt);
            context.player1.clickPrompt('Trigger');
            context.player1.clickCard(context.wampa);

            // Leia's leader unit defeats Wampa (4/5) before it can deal damage back,
            // so her "attack with another Rebel unit" trigger does not fire
            expect(context.wampa).toBeInZone('discard');
            expect(context.leiaOrgana.damage).toBe(0);
            expect(context.leiaOrgana.exhausted).toBeTrue();
        });

        it('should not offer an attack when attached to a deployed leader unit that is not Rey or Leia Organa', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hand: ['leias-lightsaber#finish-my-journey'],
                    leader: { card: 'boba-fett#daimyo', deployed: true }
                },
                player2: {
                    groundArena: ['wampa']
                }
            });

            const { context } = contextRef;

            context.player1.clickCard(context.leiasLightsaber);
            context.player1.clickCard(context.bobaFett);
            expect(context.bobaFett).toHaveExactUpgradeNames(['leias-lightsaber#finish-my-journey']);

            expect(context.player1).not.toHavePassAbilityPrompt(prompt);
            expect(context.bobaFett.exhausted).toBeFalse();
            expect(context.player2).toBeActivePlayer();
        });
    });
    // todo add a test with SKY Kylo Ren leader
});

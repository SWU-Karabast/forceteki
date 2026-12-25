describe('Adi Gallia, Rise', function() {
    integration(function(contextRef) {
        describe('Adi Gallia\'s When Played ability', function() {
            beforeEach(async function() {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        hand: ['adi-gallia#rise'],
                        groundArena: ['battlefield-marine'],
                        spaceArena: ['alliance-xwing']
                    },
                    player2: {
                        groundArena: ['indoctrinated-conscript']
                    }
                });
            });

            it('should give a friendly unit Raid 3 for this phase when Raid 3 is chosen', function() {
                const { context } = contextRef;

                context.player1.clickCard(context.adiGallia);
                expect(context.player1).toHavePrompt('Choose a keyword to give to a friendly unit');
                expect(context.player1).toHaveExactPromptButtons(['Raid 3', 'Overwhelm']);
                context.player1.clickPrompt('Raid 3');
                expect(context.player1).toHavePrompt('Choose a friendly unit to give Raid 3');
                expect(context.player1).toBeAbleToSelectExactly([context.battlefieldMarine, context.allianceXwing, context.adiGallia]);
                context.player1.clickCard(context.battlefieldMarine);

                // Verify the ongoing effect summary is reported on Adi Gallia
                expect(context.adiGallia).toHaveExactOngoingEffectsForPlayer(context.player1, [{
                    description: 'Give a friendly unit Raid 3 for this phase',
                    targets: [context.battlefieldMarine]
                }]);

                // Battlefield Marine attacks a base and gets +3/+0 from Raid 3
                context.player2.passAction();
                context.player1.clickCard(context.battlefieldMarine);
                context.player1.clickCard(context.p2Base);

                expect(context.p2Base.damage).toBe(6); // 3 power + 3 raid
            });

            it('should give a friendly unit Overwhelm for this phase when Overwhelm is chosen', function() {
                const { context } = contextRef;

                context.player1.clickCard(context.adiGallia);
                expect(context.player1).toHaveExactPromptButtons(['Raid 3', 'Overwhelm']);
                context.player1.clickPrompt('Overwhelm');
                context.player1.clickCard(context.battlefieldMarine);

                // Battlefield Marine (3 power) attacks Indoctrinated Conscript (2 HP), excess spills to base
                context.player2.passAction();
                context.player1.clickCard(context.battlefieldMarine);
                context.player1.clickCard(context.indoctrinatedConscript);

                expect(context.indoctrinatedConscript).toBeInZone('discard');
                expect(context.p2Base.damage).toBe(1);
            });

            it('should be able to target itself, stacking with its printed Raid 3', function() {
                const { context } = contextRef;

                context.player1.clickCard(context.adiGallia);
                context.player1.clickPrompt('Raid 3');
                context.player1.clickCard(context.adiGallia);

                // Adi Gallia now has both her printed Raid 3 and the granted Raid 3
                expect(context.adiGallia.getNumericKeywordTotal('raid')).toBe(6);
            });

            it('should expire at the end of the phase', function() {
                const { context } = contextRef;

                context.player1.clickCard(context.adiGallia);
                context.player1.clickPrompt('Raid 3');
                context.player1.clickCard(context.battlefieldMarine);

                // Move to next action phase
                context.moveToNextActionPhase();

                context.player1.clickCard(context.battlefieldMarine);
                context.player1.clickCard(context.p2Base);

                expect(context.p2Base.damage).toBe(3); // no Raid bonus
            });
        });
    });
});

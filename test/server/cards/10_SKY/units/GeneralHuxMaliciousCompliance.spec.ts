describe('General Hux, Malicious Compliance', function() {
    integration(function(contextRef) {
        describe('with a First Order leader', function() {
            it('should get +0/+2 and gain Overwhelm', async function() {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: 'captain-phasma#chrome-dome',
                        groundArena: ['general-hux#malicious-compliance'],
                    },
                    player2: {
                        groundArena: ['porg']
                    }
                });

                const { context } = contextRef;

                expect(context.generalHux.getPower()).toBe(4);
                expect(context.generalHux.getHp()).toBe(7);

                // attack Porg: 4 power - 1 HP = 3 excess damage to the base
                context.player1.clickCard(context.generalHux);
                context.player1.clickCard(context.porg);

                expect(context.porg).toBeInZone('discard');
                expect(context.p2Base.damage).toBe(3);
            });
        });

        describe('without a First Order leader', function() {
            it('should not get +0/+2 or Overwhelm', async function() {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: 'darth-vader#dark-lord-of-the-sith',
                        groundArena: ['general-hux#malicious-compliance'],
                    },
                    player2: {
                        leader: 'captain-phasma#chrome-dome',
                        groundArena: ['porg'],
                    }
                });

                const { context } = contextRef;

                expect(context.generalHux.getPower()).toBe(4);
                expect(context.generalHux.getHp()).toBe(5);

                context.player1.clickCard(context.generalHux);
                context.player1.clickCard(context.porg);

                expect(context.porg).toBeInZone('discard');
                expect(context.p2Base.damage).toBe(0);
            });
        });

        describe('can\'t attack bases', function() {
            it('should not be able to attack a base while an opponent controls a ground unit', async function() {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: 'captain-phasma#chrome-dome',
                        groundArena: ['general-hux#malicious-compliance'],
                    },
                    player2: {
                        groundArena: ['battlefield-marine']
                    }
                });

                const { context } = contextRef;

                context.player1.clickCard(context.generalHux);
                expect(context.player1).toBeAbleToSelectExactly([context.battlefieldMarine]);
                context.player1.clickCard(context.battlefieldMarine);

                expect(context.battlefieldMarine).toBeInZone('discard');
                expect(context.player2).toBeActivePlayer();
            });

            it('should be able to attack a base while the opponent controls only space units', async function() {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: 'captain-phasma#chrome-dome',
                        groundArena: ['general-hux#malicious-compliance', 'battlefield-marine'],
                    },
                    player2: {
                        spaceArena: ['tieln-fighter']
                    }
                });

                const { context } = contextRef;

                context.player1.clickCard(context.generalHux);
                expect(context.player1).toBeAbleToSelectExactly([context.p2Base]);
                context.player1.clickCard(context.p2Base);

                expect(context.p2Base.damage).toBe(4);
                expect(context.player2).toBeActivePlayer();
            });
        });
    });
});

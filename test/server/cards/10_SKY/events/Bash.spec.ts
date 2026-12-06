describe('Bash', function() {
    integration(function(contextRef) {
        it('should make a friendly unit deal damage equal to its remaining HP to another unit in its arena', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hand: ['bash'],
                    groundArena: [{ card: 'wampa', damage: 2 }, 'battlefield-marine'],
                },
                player2: {
                    groundArena: ['cad-bane#hostage-taker'],
                    spaceArena: ['tieln-fighter']
                }
            });

            const { context } = contextRef;

            // play Bash and choose Wampa (5 HP - 2 damage = 3 remaining HP)
            context.player1.clickCard(context.bash);
            expect(context.player1).toHavePrompt('Choose a friendly unit to deal damage equal to its remaining HP');
            expect(context.player1).toBeAbleToSelectExactly([context.wampa, context.battlefieldMarine]);
            context.player1.clickCard(context.wampa);

            // only other units in the ground arena are selectable — not Wampa itself, not the TIE in space
            expect(context.player1).toHavePrompt('Choose another unit in the same arena to take damage');
            expect(context.player1).toBeAbleToSelectExactly([context.battlefieldMarine, context.cadBane]);
            context.player1.clickCard(context.cadBane);

            expect(context.cadBane.damage).toBe(3);
            expect(context.player2).toBeActivePlayer();
        });

        it('should work for a friendly unit in the space arena', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hand: ['bash'],
                    spaceArena: ['tieln-fighter'],
                },
                player2: {
                    groundArena: ['first-legion-snowtrooper'],
                    spaceArena: ['tieln-fighter']
                }
            });

            const { context } = contextRef;

            const [p1Tie, p2Tie] = [context.player1.findCardByName('tieln-fighter'), context.player2.findCardByName('tieln-fighter')];

            context.player1.clickCard(context.bash);
            expect(context.player1).toHavePrompt('Choose a friendly unit to deal damage equal to its remaining HP');
            context.player1.clickCard(p1Tie);

            // only the enemy unit in the space arena is a legal target
            expect(context.player1).toHavePrompt('Choose another unit in the same arena to take damage');
            expect(context.player1).toBeAbleToSelectExactly([p2Tie]);
            context.player1.clickCard(p2Tie);

            expect(p2Tie.zoneName).toBe('discard');
            expect(context.player2).toBeActivePlayer();
        });

        it('should do nothing if there is no other unit in the friendly unit\'s arena', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hand: ['bash'],
                    spaceArena: ['tieln-fighter'],
                },
                player2: {
                    groundArena: ['first-legion-snowtrooper']
                }
            });

            const { context } = contextRef;

            context.player1.clickCard(context.bash);
            context.player1.clickPrompt('Play anyway');

            expect(context.bash).toBeInZone('discard');
            expect(context.firstLegionSnowtrooper.damage).toBe(0);
            expect(context.player2).toBeActivePlayer();
        });
    });
});

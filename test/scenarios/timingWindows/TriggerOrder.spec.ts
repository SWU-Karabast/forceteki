describe('The order a player is offered their simultaneous triggers in', function() {
    integration(function(contextRef) {
        it('follows the game\'s list of cards, even when one of the cards has since left play and come back', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hand: ['waylay', 'vanquish'],
                    groundArena: ['gideon-hask#ruthless-loyalist', 'agent-kallus#seeking-the-rebels'],
                    // enough for the three cards with their aspect penalties
                    resources: 30
                },
                player2: {
                    groundArena: ['chewbacca#loyal-companion']
                }
            });

            const { context } = contextRef;

            // Gideon Hask's ability stops listening for units being defeated while he is out of play, and starts again once
            // he is played: after Agent Kallus's, which comes after his in the list
            context.player1.clickCard(context.waylay);
            context.player1.clickCard(context.gideonHask);
            expect(context.gideonHask).toBeInZone('hand');

            context.player2.passAction();
            context.player1.clickCard(context.gideonHask);
            expect(context.gideonHask).toBeInZone('groundArena');

            context.player2.passAction();

            // a unique enemy unit being defeated triggers them both
            context.player1.clickCard(context.vanquish);
            context.player1.clickCard(context.chewbacca);

            expect(context.player1.currentButtons).toEqual(['Give an Experience token to a friendly unit', 'Draw a card']);

            context.player1.clickPrompt('Draw a card');
            context.player1.clickCard(context.agentKallus);

            expect(context.agentKallus).toHaveExactUpgradeNames(['experience']);
            expect(context.player1.hand.length).toBe(1);
            expect(context.player2).toBeActivePlayer();
        });
    });
});

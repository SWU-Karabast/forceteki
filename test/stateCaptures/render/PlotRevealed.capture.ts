import { captureState } from '../StateCapture';

describe('Render captures: cards revealed to be played using Plot', function() {
    integration(function(contextRef) {
        it('a leader\'s deploy with one revealed card passed on and one yet to be played', async function () {
            // This board is not mirrored: only the player deploying a leader has cards revealed, and only until the
            // triggers of the deploy are all done, so no board in the action phase can show them
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    leader: 'cal-kestis#i-cant-keep-hiding',
                    resources: ['sneaking-suspicion', 'tala-durith#i-can-get-you-inside', 'atst', 'atst'],
                },
                player2: {
                    resources: 0,
                },
            });
            const { context } = contextRef;

            context.player1.clickCard(context.calKestis);
            context.player1.clickPrompt('Deploy Cal Kestis');
            context.player1.revealPlotCards([context.sneakingSuspicion, context.talaDurith]);

            // of the two revealed cards, the one passed on is the one that comes first in player1's resources
            context.player1.clickPass('Play Tala Durith using Plot');

            // player1 has yet to decide on Sneaking Suspicion; player2 and a spectator are sent both cards face up
            captureState(context.game, 'plot-revealed', ['player1', 'player2', 'spectator']);

            context.player1.clickPass();
        });
    });
});

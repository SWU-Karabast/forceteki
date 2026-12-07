import { captureChain } from '../StateCapture';

describe('Control captures: Plot reveal', function() {
    integration(function(contextRef) {
        // deploying Cal Kestis needs 4 resources; two of them have Plot, and both can be paid for
        const boardWithPlotCards = () => ({
            phase: 'action' as const,
            player1: {
                leader: 'cal-kestis#i-cant-keep-hiding',
                resources: ['sneaking-suspicion', 'tala-durith#i-can-get-you-inside', 'atst', 'atst'],
            },
            player2: {
                resources: 0,
            },
        });

        it('the player deploying a leader chooses one of their cards with Plot and reveals it', async function () {
            await contextRef.setupTestAsync(boardWithPlotCards());
            const { context } = contextRef;

            context.player1.clickCard(context.calKestis);
            context.player1.clickPrompt('Deploy Cal Kestis');

            const chain = captureChain(context.game, 'plot-reveal');

            // nothing is chosen yet, so the done button reads Reveal None
            chain.step('player1');
            context.player1.clickCardInDisplayCardPrompt(context.sneakingSuspicion);

            // once a card is chosen, it reads Reveal
            chain.step('player1');
            context.player1.clickPrompt('Reveal');

            // player1 waits while player2 looks at the revealed card
            chain.step('player1');
            chain.save();

            context.player2.clickDone();
            context.player1.clickPass();
        });

        it('the opponent waits while the player chooses, then sees every card they reveal', async function () {
            await contextRef.setupTestAsync(boardWithPlotCards());
            const { context } = contextRef;

            context.player1.clickCard(context.calKestis);
            context.player1.clickPrompt('Deploy Cal Kestis');

            const chain = captureChain(context.game, 'plot-reveal-opponent');

            // player2 is told only that they are waiting, the same as while a player with no card to reveal pauses
            chain.step('player2');

            chain.step('player1');
            context.player1.clickPrompt('Reveal All');

            chain.step('player2');
            context.player2.clickDone();

            // player2 waits while player1 decides whether to play the revealed cards, which stay face up in
            // player1's resources
            chain.step('player2');

            // player1 has a trigger to play each of them, and passes on Tala Durith (`render/plot-revealed` has the
            // board then)
            chain.step('player1');
            context.player1.clickPass('Play Tala Durith using Plot');

            // which leaves the one to play Sneaking Suspicion
            chain.step('player1');
            chain.save();

            context.player1.clickPass();
        });

        it('the player deploying a leader with no card to play using Plot pauses', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                autoSkipPlotPause: false,
                player1: {
                    leader: 'cal-kestis#i-cant-keep-hiding',
                    resources: 4,
                },
                player2: {
                    resources: 0,
                },
            });
            const { context } = contextRef;

            context.player1.clickCard(context.calKestis);
            context.player1.clickPrompt('Deploy Cal Kestis');

            const chain = captureChain(context.game, 'plot-pause');

            // player2 sees the same as while a player chooses cards to reveal
            chain.step('player2');

            chain.step('player1');
            context.player1.clickPrompt('Skip');

            chain.step('player1');
            chain.save();
        });
    });
});

import { PlotRevealStatus } from '../../../server/game/core/Constants';

describe('Intra Action Rollback', function() {
    undoIntegration(function(contextRef) {
        it('should be able to rollback while an Attack is ongoing', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player2: {
                    base: {
                        card: 'data-vault',
                        damage: 11
                    },
                    groundArena: [
                        {
                            card: 'yoda#old-master',
                            damage: 0,
                            exhausted: true
                        },
                        {
                            card: 'yaddle#a-chance-to-make-things-right',
                            damage: 0,
                            exhausted: true
                        }
                    ],
                    hand: [
                        'takedown'
                    ],
                    hasForceToken: false,
                    hasInitiative: false,
                    resources: 9
                },
                player1: {
                    base: {
                        card: 'energy-conversion-lab',
                        damage: 5
                    },
                    hand: [
                        'annihilator#tagges-flagship',
                        'darth-vader#twilight-of-the-apprentice',
                        'director-krennic#on-the-verge-of-greatness',
                        'nightsister-warrior'
                    ],
                    hasForceToken: false,
                    hasInitiative: true,
                    leader: {
                        card: 'grand-admiral-thrawn#how-unfortunate',
                        exhausted: true
                    },
                    resources: [
                        'atst',
                        'atst',
                        'atst',
                        'atst',
                        'atst',
                        'atst',
                        'atst',
                        'atst',
                        'timely-intervention'
                    ],
                    spaceArena: [
                        {
                            card: 'chimaera#reinforcing-the-center',
                            damage: 0,
                            exhausted: true
                        }
                    ]
                }
            });

            const { context } = contextRef;

            rollback(contextRef, () => {
                context.player1.clickCard(context.timelyIntervention);
                context.player1.clickCard(context.darthVader);
                context.player1.clickPrompt('Give a Shield token to a friendly unit and to an enemy unit');
                context.player1.clickCard(context.chimaera);
                context.player1.clickCard(context.yaddle);
                context.player1.clickPrompt('Trigger');

                // target Yoda for ambush
                context.player1.clickCard(context.yoda);

                // target Yaddle for defeat ability
                context.player1.clickCard(context.yaddle);
            });

            context.player2.clickPrompt('Done');
            expect(true).toBe(true);
        });

        it('should hide the cards revealed to be played using Plot again when rolled back while a leader\'s deploy is ongoing', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    leader: 'cal-kestis#i-cant-keep-hiding',
                    resources: ['sneaking-suspicion', 'dogmatic-shock-squad', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa'],
                    deck: ['pyke-sentinel']
                }
            });

            const { context } = contextRef;

            // what player2 is sent of resources they may not see
            const hiddenCards = (count: number) => Array(count).fill({ name: undefined, revealedForPlot: undefined });

            rollback(contextRef, () => {
                expect(context.player1.resourcesSentTo(context.player2.id)).toEqual(hiddenCards(12));

                context.player1.clickCard(context.calKestis);
                context.player1.clickPrompt('Deploy Cal Kestis');
                context.player1.revealPlotCards([context.sneakingSuspicion, context.dogmaticShockSquad]);
                context.player1.clickPass('Play Sneaking Suspicion using Plot');

                // player1 has yet to decide on Dogmatic Shock Squad, so the deploy is not done
                expect(context.player1).toHavePassAbilityPrompt('Play Dogmatic Shock Squad using Plot');
                expect(context.player1.resourcesSentTo(context.player2.id)).toEqual(jasmine.arrayWithExactContents([
                    { name: 'Sneaking Suspicion', revealedForPlot: PlotRevealStatus.Passed },
                    { name: 'Dogmatic Shock Squad', revealedForPlot: PlotRevealStatus.Pending },
                    ...hiddenCards(10),
                ]));
            }, () => {
                expect(context.player1).toBeActivePlayer();
                expect(context.player1.resourcesSentTo(context.player2.id)).toEqual(hiddenCards(12));
            });
        });

        it('should offer the triggers of a leader\'s deploy in the same order when rolled back while the deploy is ongoing', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    leader: 'cal-kestis#i-cant-keep-hiding',
                    // enough for both cards, with the aspect penalty on Dogmatic Shock Squad
                    resources: ['tala-durith#i-can-get-you-inside', 'dogmatic-shock-squad', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa'],
                    deck: ['pyke-sentinel']
                }
            });

            const { context } = contextRef;

            rollback(contextRef, () => {
                context.player1.clickCard(context.calKestis);
                context.player1.clickPrompt('Deploy Cal Kestis');
                context.player1.revealPlotCards([context.talaDurith, context.dogmaticShockSquad]);
                expect(context.player1.currentButtons).toEqual(['Play Tala Durith using Plot', 'Play Dogmatic Shock Squad using Plot']);

                // Tala Durith leaves the resources, so her ability to be played using Plot stops listening for a leader's
                // deploy; rolling back puts her back, and it starts listening again, after Dogmatic Shock Squad's
                context.player1.clickPrompt('Play Tala Durith using Plot');
                expect(context.talaDurith).toBeInZone('groundArena');
                expect(context.player1).toHavePassAbilityPrompt('Play Dogmatic Shock Squad using Plot');
            }, () => {
                expect(context.player1).toBeActivePlayer();
                expect(context.talaDurith).toBeInZone('resource');
            });
        });
    });
});

describe('Albrekh, Sith Alchemist', function() {
    integration(function(contextRef) {
        it('should search the top 8 cards of the deck for an upgrade, reveal it, draw it, and make the next copy played this phase cost 2 less', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hand: ['albrekh#sith-alchemist'],
                    deck: ['death-star-plans', 'wampa', 'mandalorian-armor', 'pyke-sentinel', 'holdout-blaster', 'cartel-spacer', 'swoop-racer', 'atst', 'echo-base-defender'],
                    resources: 20,
                    groundArena: ['battlefield-marine']
                },
                player2: {
                    groundArena: ['first-legion-snowtrooper']
                }
            });

            const { context } = contextRef;

            context.player1.clickCard(context.albrekhSithAlchemist);

            // only the 3 upgrades in top 8 are selectable
            expect(context.player1).toHaveExactDisplayPromptCards({
                selectable: [context.deathStarPlans, context.mandalorianArmor, context.holdoutBlaster],
                invalid: [context.wampa, context.pykeSentinel, context.cartelSpacer, context.swoopRacer, context.atst]
            });
            expect(context.player1).toHaveEnabledPromptButton('Take nothing');

            // single selection completes immediately
            context.player1.clickCardInDisplayCardPrompt(context.deathStarPlans);

            // opponent is prompted to see the revealed card
            expect(context.player2).toHaveExactViewableDisplayPromptCards([context.deathStarPlans]);
            context.player2.clickDone();

            expect(context.deathStarPlans).toBeInZone('hand');
            expect(context.player2).toBeActivePlayer();

            context.player2.passAction();

            // play Death Star Plans: costs 2 less (0 resources instead of 2)
            const resourcesBefore = context.player1.readyResourceCount;
            context.player1.clickCard(context.deathStarPlans);
            context.player1.clickCard(context.battlefieldMarine);
            expect(context.deathStarPlans).toBeInZone('groundArena');
            expect(context.battlefieldMarine.upgrades).toContain(context.deathStarPlans);
            expect(context.player1.readyResourceCount).toBe(resourcesBefore);
        });

        it('cost reduction should apply to any copy of the card but only the first one played', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hand: ['albrekh#sith-alchemist', 'death-star-plans'],
                    deck: ['death-star-plans', 'pyke-sentinel', 'cartel-spacer', 'swoop-racer', 'atst', 'echo-base-defender', 'superlaser-technician', 'consular-security-force'],
                    resources: 20,
                    groundArena: ['battlefield-marine', 'wampa']
                }
            });

            const { context } = contextRef;

            // one copy of Death Star Plans is already in hand
            const plansInHandBefore = context.player1.hand.filter((card) => card.title === 'Death Star Plans');
            expect(plansInHandBefore.length).toBe(1);

            context.player1.clickCard(context.albrekhSithAlchemist);

            const plansInDeck = context.player1.deck.find((card) => card.title === 'Death Star Plans');
            context.player1.clickCardInDisplayCardPrompt(plansInDeck);
            context.player2.clickDone();

            const plansInHandAfter = context.player1.hand.filter((card) => card.title === 'Death Star Plans');
            expect(plansInHandAfter.length).toBe(2);

            context.player2.passAction();

            // play first copy (the one that was already in hand) for 0 instead of 2
            const resourcesBeforeFirst = context.player1.readyResourceCount;
            context.player1.clickCard(plansInHandAfter[0]);
            context.player1.clickCard(context.battlefieldMarine);
            expect(context.player1.readyResourceCount).toBe(resourcesBeforeFirst);

            context.player2.passAction();

            // the discount is used up: second copy costs full 2
            const secondPlans = context.player1.hand.find((card) => card.title === 'Death Star Plans');
            expect(secondPlans).not.toBeUndefined();
            const resourcesBeforeSecond = context.player1.readyResourceCount;
            context.player1.clickCard(secondPlans);
            context.player1.clickCard(context.wampa);
            expect(context.player1.readyResourceCount).toBe(resourcesBeforeSecond - 2);
        });

        it('cost reduction should expire at the end of the phase', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hand: ['albrekh#sith-alchemist'],
                    deck: ['death-star-plans', 'wampa', 'pyke-sentinel', 'cartel-spacer', 'swoop-racer', 'atst', 'echo-base-defender', 'superlaser-technician'],
                    resources: 20,
                    groundArena: ['battlefield-marine']
                }
            });

            const { context } = contextRef;

            context.player1.clickCard(context.albrekhSithAlchemist);
            context.player1.clickCardInDisplayCardPrompt(context.deathStarPlans);
            context.player2.clickDone();

            expect(context.deathStarPlans).toBeInZone('hand');

            // end the phase without playing the upgrade
            context.moveToNextActionPhase();

            // cost reduction has expired: Death Star Plans costs full 2
            const resourcesBefore = context.player1.readyResourceCount;
            context.player1.clickCard(context.deathStarPlans);
            context.player1.clickCard(context.battlefieldMarine);
            expect(context.player1.readyResourceCount).toBe(resourcesBefore - 2);
        });

        it('should allow taking nothing', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hand: ['albrekh#sith-alchemist'],
                    deck: ['death-star-plans', 'battlefield-marine', 'pyke-sentinel', 'cartel-spacer', 'wampa', 'swoop-racer', 'atst', 'echo-base-defender'],
                    resources: 20
                }
            });

            const { context } = contextRef;

            context.player1.clickCard(context.albrekhSithAlchemist);
            context.player1.clickPrompt('Take nothing');

            expect(context.deathStarPlans).not.toBeInZone('hand');
            expect(context.player1.hand.length).toBe(0);
            expect(context.player2).toBeActivePlayer();
        });

        it('cost reduction should apply to a copy of the card that left and re-entered hand', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    leader: 'kylo-ren#supreme-leader',
                    hand: ['albrekh#sith-alchemist', 'flight-of-the-inquisitor'],
                    deck: ['constructed-lightsaber', 'pyke-sentinel', 'cartel-spacer', 'swoop-racer', 'atst', 'echo-base-defender', 'superlaser-technician', 'consular-security-force'],
                    discard: ['gifted-urchin'],
                    resources: 20,
                    groundArena: ['fallen-jedi']
                }
            });

            const { context } = contextRef;

            // search the top 8 and draw Constructed Lightsaber
            context.player1.clickCard(context.albrekhSithAlchemist);
            context.player1.clickCardInDisplayCardPrompt(context.constructedLightsaber);
            context.player2.clickDone();
            expect(context.constructedLightsaber).toBeInZone('hand');

            context.player2.passAction();

            // discard Constructed Lightsaber to pay for Kylo Ren's leader ability
            context.player1.clickCard(context.kyloRen);
            context.player1.clickPrompt('Give an Experience token to a unit');
            context.player1.clickCard(context.fallenJedi);
            context.player1.clickCard(context.constructedLightsaber);
            expect(context.constructedLightsaber).toBeInZone('discard');

            context.player2.passAction();

            // return it to hand with Flight of the Inquisitor: it is now a new copy of the card
            context.player1.clickCard(context.flightOfTheInquisitor);
            context.player1.clickPrompt('Trigger');
            context.player1.clickCard(context.giftedUrchin);
            context.player1.clickCard(context.constructedLightsaber);
            expect(context.constructedLightsaber).toBeInZone('hand');

            context.player2.passAction();

            // the discount still applies by title: costs 1 instead of 3 (aspect-free, no penalty)
            const resourcesBefore = context.player1.readyResourceCount;
            context.player1.clickCard(context.constructedLightsaber);
            context.player1.clickCard(context.fallenJedi);
            expect(context.fallenJedi.upgrades).toContain(context.constructedLightsaber);
            expect(context.player1.readyResourceCount).toBe(resourcesBefore - 1);
        });
    });
});

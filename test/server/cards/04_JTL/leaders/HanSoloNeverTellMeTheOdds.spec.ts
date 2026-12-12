
describe('Han Solo, Never Tell Me the Odds', function() {
    integration(function(contextRef) {
        describe('Han Solo, Never Tell Me the Odds\'s undeployed ability', function() {
            it('should reveal a 1-cost card from the top of his deck and attack with a 3-cost unit with +1/+0 for the attack', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: 'han-solo#never-tell-me-the-odds',
                        deck: ['daring-raid'],
                        groundArena: ['echo-base-defender']
                    }
                });

                const { context } = contextRef;

                context.player1.clickCard(context.hanSolo);
                context.player1.clickPrompt('Reveal the top card of your deck');
                expect(context.getChatLogs(1)[0]).toContain(context.daringRaid.title);

                expect(context.player1).toHaveExactViewableDisplayPromptCards([context.daringRaid]);
                context.player1.clickDone();

                expect(context.player1).toBeAbleToSelectExactly([context.echoBaseDefender]);
                expect(context.hanSolo.exhausted).toBeTrue();

                context.player1.clickCard(context.echoBaseDefender);
                context.player1.clickCard(context.p2Base);
                expect(context.p2Base.damage).toBe(5);
            });

            it('should not give +1/+0 when the revealed card is the same odd cost as the attacker', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: 'han-solo#never-tell-me-the-odds',
                        deck: ['hello-there'],
                        groundArena: ['echo-base-defender']
                    }
                });

                const { context } = contextRef;

                context.player1.clickCard(context.hanSolo);
                context.player1.clickPrompt('Reveal the top card of your deck');
                expect(context.getChatLogs(1)[0]).toContain(context.helloThere.title);
                expect(context.player1).toHaveExactViewableDisplayPromptCards([context.helloThere]);
                context.player1.clickDone();

                expect(context.player1).toBeAbleToSelectExactly([context.echoBaseDefender]);
                expect(context.hanSolo.exhausted).toBeTrue();

                context.player1.clickCard(context.echoBaseDefender);
                context.player1.clickCard(context.p2Base);
                expect(context.p2Base.damage).toBe(4);
            });

            it('should not give +1/+0 when the revealed card is a different even cost than the attacker', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: 'han-solo#never-tell-me-the-odds',
                        deck: ['surprise-strike'],
                        groundArena: ['modded-cohort']
                    }
                });

                const { context } = contextRef;

                context.player1.clickCard(context.hanSolo);
                context.player1.clickPrompt('Reveal the top card of your deck');
                expect(context.getChatLogs(1)[0]).toContain(context.surpriseStrike.title);
                expect(context.player1).toHaveExactViewableDisplayPromptCards([context.surpriseStrike]);
                context.player1.clickDone();

                expect(context.player1).toBeAbleToSelectExactly([context.moddedCohort]);
                expect(context.hanSolo.exhausted).toBeTrue();
                context.player1.clickCard(context.moddedCohort);
                context.player1.clickCard(context.p2Base);
                expect(context.p2Base.damage).toBe(4);
            });

            it('should only reveal a card if there are no friendly units', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: 'han-solo#never-tell-me-the-odds',
                        deck: ['hello-there']
                    }
                });

                const { context } = contextRef;

                context.player1.clickCard(context.hanSolo);
                context.player1.clickPrompt('Reveal the top card of your deck');
                expect(context.getChatLogs(1)[0]).toContain(context.helloThere.title);
                expect(context.player1).toHaveExactViewableDisplayPromptCards([context.helloThere]);
                context.player1.clickDone();

                expect(context.hanSolo.exhausted).toBeTrue();
                expect(context.player2).toBeActivePlayer();
            });

            it('should only attack if there are no cards in the deck', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: 'han-solo#never-tell-me-the-odds',
                        groundArena: ['echo-base-defender'],
                        deck: []
                    }
                });

                const { context } = contextRef;

                context.player1.clickCard(context.hanSolo);
                context.player1.clickPrompt('Reveal the top card of your deck');
                expect(context.getChatLogs(1)[0]).toEqual('player1 uses Han Solo, exhausting Han Solo');

                expect(context.player1).toBeAbleToSelectExactly([context.echoBaseDefender]);
                expect(context.hanSolo.exhausted).toBeTrue();
                context.player1.clickCard(context.echoBaseDefender);
                context.player1.clickCard(context.p2Base);
                expect(context.p2Base.damage).toBe(4);
                expect(context.player2).toBeActivePlayer();
            });
        });

        describe('Han Solo, Never Tell Me the Odds\'s When Deployed ability', function() {
            it('does nothing if deployed as a unit', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: 'han-solo#never-tell-me-the-odds',
                        hand: ['republic-attack-pod'],
                        resources: 6
                    }
                });

                const { context } = contextRef;

                // Spend all 6 resources
                context.player1.clickCard(context.republicAttackPod);
                expect(context.player1.readyResourceCount).toBe(0);
                context.player2.passAction();

                // Attach Han Solo to a unit
                context.player1.clickCard(context.hanSolo);
                expect(context.player1).toHaveExactPromptButtons(['Cancel', 'Reveal the top card of your deck', 'Deploy Han Solo', 'Deploy Han Solo as a Pilot']);
                context.player1.clickPrompt('Deploy Han Solo');
                expect(context.hanSolo.getPower()).toBe(3);
                expect(context.hanSolo.getHp()).toBe(7);
                expect(context.player1.readyResourceCount).toBe(0);
                expect(context.player2).toBeActivePlayer();
            });

            it('can attach as a pilot leader and give proper resource boost', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: 'han-solo#never-tell-me-the-odds',
                        hand: ['republic-attack-pod'],
                        spaceArena: ['concord-dawn-interceptors'],
                        resources: 6
                    }
                });

                const { context } = contextRef;

                // Spend all 6 resources
                context.player1.clickCard(context.republicAttackPod);
                expect(context.player1.readyResourceCount).toBe(0);
                context.player2.passAction();

                // Attach Han Solo to a unit
                context.player1.clickCard(context.hanSolo);
                expect(context.player1).toHaveExactPromptButtons(['Cancel', 'Reveal the top card of your deck', 'Deploy Han Solo', 'Deploy Han Solo as a Pilot']);
                context.player1.clickPrompt('Deploy Han Solo as a Pilot');
                expect(context.player2).not.toBeActivePlayer();
                expect(context.player1).toBeAbleToSelectExactly([context.concordDawnInterceptors, context.republicAttackPod]);
                context.player1.clickCard(context.concordDawnInterceptors);
                expect(context.concordDawnInterceptors.getPower()).toBe(4);
                expect(context.concordDawnInterceptors.getHp()).toBe(8);
            });

            it('will ready resources equal to the number of odds units and upgrades', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: 'han-solo#never-tell-me-the-odds',
                        hand: ['republic-attack-pod'],
                        spaceArena: [{ card: 'concord-dawn-interceptors', upgrades: ['snapshot-reflexes'] }],
                        resources: 6
                    }
                });

                const { context } = contextRef;

                // Spend all 6 resources
                context.player1.clickCard(context.republicAttackPod);
                expect(context.player1.readyResourceCount).toBe(0);
                context.player2.passAction();

                // Attach Han Solo to a unit
                context.player1.clickCard(context.hanSolo);
                expect(context.player1).toHaveExactPromptButtons(['Cancel', 'Reveal the top card of your deck', 'Deploy Han Solo', 'Deploy Han Solo as a Pilot']);
                context.player1.clickPrompt('Deploy Han Solo as a Pilot');
                expect(context.player2).not.toBeActivePlayer();
                expect(context.player1).toBeAbleToSelectExactly([context.concordDawnInterceptors, context.republicAttackPod]);
                context.player1.clickCard(context.concordDawnInterceptors);

                // Han should ready 4 resources
                expect(context.player1.readyResourceCount).toBe(3);
            });

            it('counts friendly odd-costed upgrades attached to the base', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: 'han-solo#never-tell-me-the-odds',
                        base: {
                            card: 'origin-tree',
                            upgrades: ['insurgent-camp']
                        },
                        hand: ['republic-attack-pod'],
                        resources: 6
                    }
                });

                const { context } = contextRef;

                // Spend all 6 resources
                context.player1.clickCard(context.republicAttackPod);
                expect(context.player1.readyResourceCount).toBe(0);
                context.player2.passAction();

                context.player1.clickCard(context.hanSolo);
                context.player1.clickPrompt('Deploy Han Solo as a Pilot');
                context.player1.clickCard(context.republicAttackPod);

                // Han should ready 2 resources - for himself and Insurgent Camp
                expect(context.player1.readyResourceCount).toBe(2);
            });

            it('does not count friendly even-costed units or upgrades', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: 'han-solo#never-tell-me-the-odds',
                        hand: ['republic-attack-pod'],
                        groundArena: ['wampa'],
                        spaceArena: ['alliance-xwing'],
                        resources: 6
                    }
                });

                const { context } = contextRef;

                // Spend all 6 resources
                context.player1.clickCard(context.republicAttackPod);
                expect(context.player1.readyResourceCount).toBe(0);
                context.player2.passAction();

                // Attach Han Solo to a unit
                context.player1.clickCard(context.hanSolo);
                expect(context.player1).toHaveExactPromptButtons(['Cancel', 'Reveal the top card of your deck', 'Deploy Han Solo', 'Deploy Han Solo as a Pilot']);
                context.player1.clickPrompt('Deploy Han Solo as a Pilot');
                context.player1.clickCard(context.republicAttackPod);

                // Han should ready 1 reesource - for just himself
                expect(context.player1.readyResourceCount).toBe(1);
            });

            it('does not count enemy odd-costed units or upgrades', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: 'han-solo#never-tell-me-the-odds',
                        hand: ['republic-attack-pod'],
                        resources: 6
                    },
                    player2: {
                        spaceArena: ['concord-dawn-interceptors'],
                        groundArena: [{ card: 'moisture-farmer', upgrades: ['snapshot-reflexes'] }]
                    }
                });

                const { context } = contextRef;

                // Spend all 6 resources
                context.player1.clickCard(context.republicAttackPod);
                expect(context.player1.readyResourceCount).toBe(0);
                context.player2.passAction();

                // Attach Han Solo to a unit
                context.player1.clickCard(context.hanSolo);
                expect(context.player1).toHaveExactPromptButtons(['Cancel', 'Reveal the top card of your deck', 'Deploy Han Solo', 'Deploy Han Solo as a Pilot']);
                context.player1.clickPrompt('Deploy Han Solo as a Pilot');
                context.player1.clickCard(context.republicAttackPod);

                // Han should ready 1 reesource - for just himself
                expect(context.player1.readyResourceCount).toBe(1);
            });

            // Ruling 2025-09-29: all cards to be played with Plot are revealed when the leader deploys,
            // then each Plot is played one at a time. Like Smuggle, a Plot card and the card that
            // replaces it from the deck enter play at the same time, so the resource count stays
            // consistent while resolving Plots — and Han's "ready a resource per odd-cost unit/upgrade"
            // can be sequenced with Plot resolution to ready resources for subsequent Plots.
            it('interacts with Plot: resources readied by Han\'s deploy can be sequenced with Plot cards', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: 'han-solo#never-tell-me-the-odds',
                        hand: ['republic-attack-pod'],
                        spaceArena: ['concord-dawn-interceptors'],
                        resources: ['sneaking-suspicion', 'atst', 'atst', 'atst', 'atst', 'atst'],
                        deck: ['moisture-farmer']
                    }
                });

                const { context } = contextRef;

                // Spend all 6 resources
                context.player1.clickCard(context.republicAttackPod);
                expect(context.player1.readyResourceCount).toBe(0);
                context.player2.passAction();

                context.player1.clickCard(context.hanSolo);
                context.player1.clickPrompt('Deploy Han Solo as a Pilot');
                context.player1.clickCard(context.concordDawnInterceptors);

                // Sneaking Suspicion can't be paid for yet, but can still be revealed
                expect(context.player1).toHaveExactSelectableDisplayPromptCards([context.sneakingSuspicion]);
                context.player1.revealPlotCards([context.sneakingSuspicion]);

                expect(context.player1).toHaveExactTriggerResolutionPrompt([
                    'For each friendly unit or upgrade that has an odd cost, ready a resource.',
                    { title: 'Play Sneaking Suspicion using Plot', optional: true, hasEffect: false },
                ]);

                // Han readies a resource for himself and one for Concord Dawn Interceptors...
                context.player1.clickPrompt('For each friendly unit or upgrade that has an odd cost, ready a resource.');
                expect(context.player1.readyResourceCount).toBe(2);

                // ...which pay for Sneaking Suspicion
                expect(context.player1).toHavePassAbilityPrompt('Play Sneaking Suspicion using Plot');
                context.player1.clickPrompt('Trigger');
                expect(context.player1).toBeAbleToSelectExactly([context.concordDawnInterceptors, context.republicAttackPod]);
                context.player1.clickCard(context.republicAttackPod);

                expect(context.sneakingSuspicion).toBeAttachedTo(context.republicAttackPod);
                expect(context.moistureFarmer).toBeInZone('resource');
                expect(context.player2).toBeActivePlayer();
            });
        });
    });
});
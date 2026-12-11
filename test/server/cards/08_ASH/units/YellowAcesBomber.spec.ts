describe('Yellow Aces bomber', function() {
    integration(function(contextRef) {
        it('should deal 2 damage to friendly base if attacking while upgraded', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    spaceArena: [{ card: 'yellow-aces-bomber', upgrades: ['shield'] }],
                    groundArena: ['wampa']
                },
                player2: {
                    spaceArena: ['awing']
                }
            });

            const { context } = contextRef;

            context.player1.clickCard(context.yellowAcesBomber);
            context.player1.clickCard(context.p2Base);
            expect(context.player1).toHavePrompt('Deal 2 damage to a base');
            expect(context.player1).not.toHaveChooseNothingButton();
            expect(context.player1).toBeAbleToSelectExactly([context.p1Base, context.p2Base]);
            context.player1.clickCard(context.p1Base);

            expect(context.p1Base.damage).toBe(2);
            expect(context.p2Base.damage).toBe(2);

            expect(context.player2).toBeActivePlayer();
        });

        it('should deal 2 damage to enemy base if attacking while upgraded', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    spaceArena: [{ card: 'yellow-aces-bomber', upgrades: ['shield'] }],
                    groundArena: ['wampa']
                },
                player2: {
                    spaceArena: ['awing']
                }
            });

            const { context } = contextRef;

            context.player1.clickCard(context.yellowAcesBomber);
            context.player1.clickCard(context.p2Base);
            expect(context.player1).toHavePrompt('Deal 2 damage to a base');
            expect(context.player1).not.toHaveChooseNothingButton();
            expect(context.player1).toBeAbleToSelectExactly([context.p1Base, context.p2Base]);
            context.player1.clickCard(context.p2Base);

            expect(context.p1Base.damage).toBe(0);
            expect(context.p2Base.damage).toBe(4);

            expect(context.player2).toBeActivePlayer();
        });

        it('should not deal 2 damage to a base if attacking while not upgraded', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    spaceArena: ['yellow-aces-bomber'],
                    groundArena: ['wampa']
                },
                player2: {
                    spaceArena: ['awing']
                }
            });

            const { context } = contextRef;

            context.player1.clickCard(context.yellowAcesBomber);
            context.player1.clickCard(context.p2Base);
            expect(context.player1).not.toHavePrompt('Deal 2 damage to a base');

            expect(context.p1Base.damage).toBe(0);
            expect(context.p2Base.damage).toBe(2);

            expect(context.player2).toBeActivePlayer();
        });

        it('should deal 2 damage to a base if attacking while upgraded with support', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hand: ['yellow-aces-bomber'],
                    groundArena: [{ card: 'wampa', upgrades: ['shield'] }]
                },
                player2: {
                    spaceArena: ['awing']
                }
            });

            const { context } = contextRef;

            context.player1.clickCard(context.yellowAcesBomber);
            context.player1.clickCard(context.wampa);
            context.player1.clickCard(context.p2Base);
            expect(context.player1).toHavePrompt('Deal 2 damage to a base');
            expect(context.player1).not.toHaveChooseNothingButton();
            expect(context.player1).toBeAbleToSelectExactly([context.p1Base, context.p2Base]);
            context.player1.clickCard(context.p2Base);

            expect(context.p1Base.damage).toBe(0);
            expect(context.p2Base.damage).toBe(6);

            expect(context.player2).toBeActivePlayer();
        });

        it('should not deal 2 damage to a base if attacking while not upgraded with support', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hand: ['yellow-aces-bomber'],
                    groundArena: ['wampa']
                },
                player2: {
                    spaceArena: ['awing']
                }
            });

            const { context } = contextRef;

            context.player1.clickCard(context.yellowAcesBomber);
            context.player1.clickCard(context.wampa);
            context.player1.clickCard(context.p2Base);
            expect(context.player1).not.toHavePrompt('Deal 2 damage to a base');

            expect(context.p1Base.damage).toBe(0);
            expect(context.p2Base.damage).toBe(4);

            expect(context.player2).toBeActivePlayer();
        });

        it('should not throw and still deal 2 damage to a base if it was defeated while upgraded before its On Attack resolves', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    leader: 'luke-skywalker#hero-of-yavin',
                    spaceArena: [{ card: 'yellow-aces-bomber', damage: 3 }]
                },
                player2: {
                    spaceArena: ['awing'],
                    hand: ['daring-raid', 'daring-raid']
                }
            });

            const { context } = contextRef;

            // Luke deploys as a Pilot on the bomber (+5 HP), so it gains his On Attack: deal 3 damage to a unit
            context.player1.clickCard(context.lukeSkywalker);
            context.player1.clickPrompt('Deploy Luke Skywalker as a Pilot');
            context.player1.clickCard(context.yellowAcesBomber);

            // bring the bomber (9 HP, 3 damage) down to 2 HP remaining, within reach of Luke's 3 damage
            const [firstRaid, secondRaid] = context.player2.findCardsByName('daring-raid');
            context.player2.clickCard(firstRaid);
            context.player2.clickCard(context.yellowAcesBomber);
            context.player1.passAction();
            context.player2.clickCard(secondRaid);
            context.player2.clickCard(context.yellowAcesBomber);
            expect(context.yellowAcesBomber.damage).toBe(7);

            context.player1.clickCard(context.yellowAcesBomber);
            context.player1.clickCard(context.p2Base);

            // both On Attack triggers are on the bomber: resolve Luke's first, defeating the bomber
            expect(context.player1).toHaveExactPromptButtons(['Deal 3 damage to a unit', 'Deal 2 damage to a base']);
            context.player1.clickPrompt('Deal 3 damage to a unit');
            context.player1.clickCard(context.yellowAcesBomber);

            expect(context.yellowAcesBomber).toBeInZone('discard');

            // the bomber's own On Attack still resolves and asks for its base target
            expect(context.player1).toBeAbleToSelectExactly([context.p1Base, context.p2Base]);
            context.player1.clickCard(context.p2Base);

            expect(context.p1Base.damage).toBe(0);
            // the bomber had Luke attached when it was defeated, so it was still upgraded
            expect(context.p2Base.damage).toBe(2);
            expect(context.player2).toBeActivePlayer();
        });
    });
});
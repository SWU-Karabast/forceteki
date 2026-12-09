describe('Vernestra Rwoh, We Should Handle This Ourselves', function() {
    integration(function(contextRef) {
        describe('her additional play cost and pre-enter-play ability', function() {
            describe('when the discard pile has a mix of valid and invalid targets', function() {
                beforeEach(async function() {
                    await contextRef.setupTestAsync({
                        phase: 'action',
                        player1: {
                            hand: ['vernestra-rwoh#we-should-handle-this-ourselves'],
                            discard: ['veteran-fleet-officer', 'youngling-padawan', 'repair', 'atst'],
                            deck: ['wampa']
                        }
                    });
                });

                it('copies both When Played abilities when two different units are chosen', function() {
                    const { context } = contextRef;

                    context.player1.clickCard(context.vernestraRwoh);

                    // the additional-cost prompt clearly states the "up to 2" selection and its destination
                    expect(context.player1).toHavePrompt('Put up to 2 units on the bottom of your deck');
                    // only units costing 5 or less are selectable; the event and the 6-cost AT-ST are excluded
                    expect(context.player1).toBeAbleToSelectExactly([context.veteranFleetOfficer, context.younglingPadawan]);
                    expect(context.player1).toHaveEnabledPromptButtons(['Choose nothing', 'Cancel']); // Cancel button is offered while nothing is selected

                    context.player1.clickCard(context.veteranFleetOfficer);
                    context.player1.clickCard(context.younglingPadawan);
                    expect(context.player1).toHaveEnabledPromptButtons(['Choose nothing', 'Done']); // Done is enabled after selection
                    context.player1.clickPrompt('Done');

                    // the play log spells out the cost paid and the abilities copied
                    expect(context.getChatLogs(2)).toEqual([
                        'player1 plays Vernestra Rwoh, moving 2 cards to the bottom of their deck',
                        'player1 uses Vernestra Rwoh to copy the "When Played" abilities of Veteran Fleet Officer and Youngling Padawan for this phase'
                    ]);

                    // both chosen units were moved to the bottom of the deck; the rest of the discard is untouched
                    expect(context.veteranFleetOfficer).toBeInZone('deck');
                    expect(context.younglingPadawan).toBeInZone('deck');
                    expect(context.repair).toBeInZone('discard');
                    expect(context.atst).toBeInZone('discard');

                    // both copied "When Played" abilities are pending; the player picks the resolution order
                    expect(context.player1).toHavePrompt('You have multiple triggers to resolve. Choose which to resolve first:');
                    expect(context.player1).toHaveEnabledPromptButtons(['Create an X-Wing token', 'The Force is with you']);
                    context.player1.clickPrompt('Create an X-Wing token');

                    expect(context.vernestraRwoh).toBeInZone('groundArena');
                    expect(context.player1.findCardsByName('xwing').length).toBe(1);
                    expect(context.player1.hasTheForce).toBe(true);
                    expect(context.player2).toBeActivePlayer();
                });

                it('copies the When Played ability of a single chosen unit', function() {
                    const { context } = contextRef;

                    context.player1.clickCard(context.vernestraRwoh);
                    expect(context.player1).toHavePrompt('Put up to 2 units on the bottom of your deck');
                    context.player1.clickCard(context.veteranFleetOfficer);
                    context.player1.clickPrompt('Done');

                    // the play log reflects the single card moved, the single ability copied, and its immediate resolution
                    // (no order prompt for a single trigger)
                    expect(context.getChatLogs(3)).toEqual([
                        'player1 plays Vernestra Rwoh, moving a card to the bottom of their deck',
                        'player1 uses Vernestra Rwoh to copy the "When Played" abilities of Veteran Fleet Officer for this phase',
                        'player1 uses Vernestra Rwoh\'s gained ability from Veteran Fleet Officer to create an X-Wing token'
                    ]);

                    expect(context.veteranFleetOfficer).toBeInZone('deck');
                    expect(context.younglingPadawan).toBeInZone('discard');
                    expect(context.repair).toBeInZone('discard');
                    expect(context.atst).toBeInZone('discard');

                    // only Veteran Fleet Officer's "Create an X-Wing token" ability was copied
                    expect(context.vernestraRwoh).toBeInZone('groundArena');
                    expect(context.player1.findCardsByName('xwing').length).toBe(1);
                    expect(context.player1.hasTheForce).toBe(false);
                    expect(context.player2).toBeActivePlayer();
                });

                it('lets the player choose nothing even though valid targets exist', function() {
                    const { context } = contextRef;

                    context.player1.clickCard(context.vernestraRwoh);
                    expect(context.player1).toHavePrompt('Put up to 2 units on the bottom of your deck');
                    expect(context.player1).toBeAbleToSelectExactly([context.veteranFleetOfficer, context.younglingPadawan]);
                    context.player1.clickPrompt('Choose nothing');

                    // the play log reads cleanly for a zero-card payment (no copy message follows, since nothing was chosen)
                    expect(context.getChatLogs(1)).toEqual(['player1 plays Vernestra Rwoh, moving 0 cards to the bottom of their deck']);

                    // nothing moved out of the discard pile
                    expect(context.veteranFleetOfficer).toBeInZone('discard');
                    expect(context.younglingPadawan).toBeInZone('discard');
                    expect(context.repair).toBeInZone('discard');
                    expect(context.atst).toBeInZone('discard');

                    // no When Played ability was copied, so nothing triggers on entering play
                    expect(context.vernestraRwoh).toBeInZone('groundArena');
                    expect(context.player1.findCardsByName('xwing').length).toBe(0);
                    expect(context.player1.hasTheForce).toBe(false);
                    expect(context.player2).toBeActivePlayer();
                });

                it('lets the player cancel out of playing her from the additional-cost prompt', function() {
                    const { context } = contextRef;

                    context.player1.clickCard(context.vernestraRwoh);
                    expect(context.player1).toHavePrompt('Put up to 2 units on the bottom of your deck');
                    context.player1.clickPrompt('Cancel');

                    // the play was aborted: Vernestra is back in hand and no cost was paid
                    expect(context.vernestraRwoh).toBeInZone('hand');
                    expect(context.player1.exhaustedResourceCount).toBe(0);

                    // nothing moved out of the discard pile
                    expect(context.veteranFleetOfficer).toBeInZone('discard');
                    expect(context.younglingPadawan).toBeInZone('discard');
                    expect(context.repair).toBeInZone('discard');
                    expect(context.atst).toBeInZone('discard');

                    // canceling backs out of the action before any state change, so player1 is still active
                    expect(context.player1).toBeActivePlayer();
                });
            });

            describe('when only one valid unit is in the discard pile', function() {
                beforeEach(async function() {
                    await contextRef.setupTestAsync({
                        phase: 'action',
                        player1: {
                            hand: ['vernestra-rwoh#we-should-handle-this-ourselves'],
                            discard: ['favorable-delegate'],
                            deck: ['wampa']
                        }
                    });
                });

                it('is still playable and copies that unit\'s When Played ability', function() {
                    const { context } = contextRef;

                    context.player1.clickCard(context.vernestraRwoh);
                    expect(context.player1).toBeAbleToSelectExactly([context.favorableDelegate]);
                    context.player1.clickCard(context.favorableDelegate);
                    context.player1.clickPrompt('Done');

                    expect(context.favorableDelegate).toBeInZone('deck');
                    expect(context.vernestraRwoh).toBeInZone('groundArena');

                    // Vernestra gained Favorable Delegate's "When Played: Draw a card" ability, drawing the deck's top card
                    expect(context.wampa).toBeInZone('hand');
                    expect(context.player2).toBeActivePlayer();
                });
            });

            describe('when the discard pile is empty', function() {
                beforeEach(async function() {
                    await contextRef.setupTestAsync({
                        phase: 'action',
                        player1: {
                            hand: ['vernestra-rwoh#we-should-handle-this-ourselves'],
                            deck: ['wampa']
                        }
                    });
                });

                it('is still playable as a vanilla unit with no additional cost paid', function() {
                    const { context } = contextRef;

                    context.player1.clickCard(context.vernestraRwoh);

                    // no cost selection prompt appears since there are no valid targets; she enters play immediately
                    expect(context.vernestraRwoh).toBeInZone('groundArena');
                    expect(context.wampa).toBeInZone('deck');
                    expect(context.player2).toBeActivePlayer();
                });
            });
        });

        describe('when Vernestra is blanked in hand (all abilities lost)', function() {
            beforeEach(async function() {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        hand: ['galen-erso#youll-never-win']
                    },
                    player2: {
                        hand: ['vernestra-rwoh#we-should-handle-this-ourselves'],
                        discard: ['favorable-delegate'],
                        deck: ['wampa']
                    }
                });
            });

            it('loses her additional play cost and pre-enter-play ability, playing as a vanilla unit', function() {
                const { context } = contextRef;

                // Galen Erso names Vernestra, blanking her in player2's hand (including out of play)
                context.player1.clickCard(context.galenErso);
                context.player1.chooseListOption('Vernestra Rwoh');

                // player2 plays the blanked Vernestra: no additional cost prompt, no gained "When Played" ability
                context.player2.clickCard(context.vernestraRwoh);

                // the additional cost was not charged: the discard unit stays put
                expect(context.favorableDelegate).toBeInZone('discard');
                // no copied "When Played: Draw a card" ability fired
                expect(context.wampa).toBeInZone('deck');

                expect(context.vernestraRwoh).toBeInZone('groundArena');
                expect(context.player1).toBeActivePlayer();
            });
        });

        describe('when an opponent plays Vernestra from the controller\'s resources via Tear This Ship Apart', function() {
            beforeEach(async function() {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: 'jabba-the-hutt#crime-boss',
                        base: 'echo-base',
                        hand: ['tear-this-ship-apart'],
                        discard: ['veteran-fleet-officer', 'repair', 'atst']
                    },
                    player2: {
                        resources: ['vernestra-rwoh#we-should-handle-this-ourselves', 'wampa']
                    }
                });
            });

            it('prompts the playing player for the additional cost, drawn from their own discard pile, and copies the "When Played" ability', function() {
                const { context } = contextRef;

                context.player1.clickCard(context.tearThisShipApart);
                expect(context.player1).toHaveExactDisplayPromptCards({
                    selectable: [context.vernestraRwoh, context.wampa],
                    invalid: []
                });
                context.player1.clickCardInDisplayCardPrompt(context.vernestraRwoh);

                // player1 is playing the card, so player1's own discard pile is used for the additional cost,
                // not player2's (the owner/original controller of the resourced Vernestra)
                expect(context.player1).toBeActivePlayer();
                expect(context.player1).toBeAbleToSelectExactly([context.veteranFleetOfficer]);
                context.player1.clickCard(context.veteranFleetOfficer);
                context.player1.clickPrompt('Done');

                expect(context.veteranFleetOfficer).toBeInZone('deck', context.player1);
                expect(context.repair).toBeInZone('discard', context.player1);
                expect(context.atst).toBeInZone('discard', context.player1);

                // the pre-enter-play ability resolves for player1 even though player2 still controls Vernestra
                // while she sits in player2's resource row, so the bottomed unit's "When Played" ability fires
                expect(context.getChatLogs(3)).toEqual([
                    'player1 uses Vernestra Rwoh to copy the "When Played" abilities of Veteran Fleet Officer for this phase',
                    'player1 uses Tear This Ship Apart to move the top card of player2\'s deck to their resources',
                    'player1 uses Vernestra Rwoh\'s gained ability from Veteran Fleet Officer to create an X-Wing token'
                ]);
                expect(context.player1.findCardsByName('xwing').length).toBe(1);

                // Vernestra enters play under player1's control (the one who played her for free)
                expect(context.vernestraRwoh).toBeInZone('groundArena', context.player1);
                // Tear This Ship Apart itself costs 7 (no aspect penalty); Vernestra was played for free
                expect(context.player1.exhaustedResourceCount).toBe(7);
                expect(context.player2).toBeActivePlayer();
            });
        });

        describe('the copied "When Played" abilities are gained only for the phase', function() {
            beforeEach(async function() {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: 'lando-calrissian#full-sabacc',
                        base: 'echo-base',
                        discard: ['veteran-fleet-officer'],
                        deck: ['wampa'],
                        hand: [
                            'vernestra-rwoh#we-should-handle-this-ourselves',
                            'fives#i-have-proof'
                        ],
                    }
                });

                const { context } = contextRef;

                // Vernestra copies Veteran Fleet Officer's "When Played: Create an X-Wing token"
                context.player1.clickCard(context.vernestraRwoh);
                context.player1.clickCard(context.veteranFleetOfficer);
                context.player1.clickPrompt('Done');

                expect(context.vernestraRwoh).toBeInZone('groundArena');
                expect(context.player1.findCardsByName('xwing').length).toBe(1);
            });

            it('can be copied by Fives in the same phase Vernestra was played', function() {
                const { context } = contextRef;

                context.player2.passAction();

                // Play Fives, copying Vernestra's gained When Played ability
                context.player1.clickCard(context.fives);

                // Vernestra still has her gained "When Played" ability this phase
                expect(context.player1).toBeAbleToSelectExactly([context.vernestraRwoh]);
                context.player1.clickCard(context.vernestraRwoh);

                // TODO: This ability does not fire (GH Issue #2886)
                // expect(context.player1.findCardsByName('xwing').length).toBe(2);
                expect(context.fives).toBeInZone('groundArena');
                expect(context.player2).toBeActivePlayer();
            });

            it('cannot be copied by Fives in a later phase because they expire at end of phase', function() {
                const { context } = contextRef;

                context.moveToNextActionPhase();

                // Play Fives
                context.player1.clickCard(context.fives);

                // Vernestra is not selectable because she no longer has the When Played abilities from the previous phase
                expect(context.player1).not.toBeAbleToSelect(context.vernestraRwoh);

                expect(context.fives).toBeInZone('groundArena');
                expect(context.player1.findCardsByName('xwing').length).toBe(1);
                expect(context.player2).toBeActivePlayer();
            });
        });

        describe('when she copies two similar indirect damage abilities', function() {
            beforeEach(async function() {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        hand: ['vernestra-rwoh#we-should-handle-this-ourselves'],
                        discard: ['kimogila-heavy-fighter', 'guerilla-soldier'],
                        deck: ['wampa']
                    },
                    player2: {
                        groundArena: ['battlefield-marine']
                    }
                });
            });

            it('tells the opponent which copied ability each indirect damage prompt comes from', function() {
                const { context } = contextRef;

                context.player1.clickCard(context.vernestraRwoh);
                context.player1.clickCard(context.kimogilaHeavyFighter);
                context.player1.clickCard(context.guerillaSoldier);
                context.player1.clickPrompt('Done');

                expect(context.player1).toHaveExactPromptButtons([
                    'Deal 3 indirect damage to a player',
                    'Deal 3 indirect damage to a player. If a base is damaged this way, ready this unit'
                ]);
                context.player1.clickPrompt('Deal 3 indirect damage to a player');
                context.player1.clickPrompt('Deal indirect damage to opponent');

                // Kimogila Heavy Fighter's copy exhausts the units it damages, so the opponent needs to know it is that one
                expect(context.player2).toHavePrompt('Distribute 3 indirect damage among targets for Vernestra Rwoh\'s gained ability from Kimogila Heavy Fighter');
                expect(context.player1).toHavePrompt('Waiting for opponent to choose targets for Vernestra Rwoh\'s gained ability from Kimogila Heavy Fighter');
                context.player2.setDistributeIndirectDamagePromptState(new Map([
                    [context.battlefieldMarine, 1],
                    [context.p2Base, 2]
                ]));

                expect(context.battlefieldMarine.damage).toBe(1);
                expect(context.battlefieldMarine.exhausted).toBeTrue();
                expect(context.vernestraRwoh.exhausted).toBeTrue();

                context.player1.clickPrompt('Deal indirect damage to opponent');

                // Guerilla Soldier's copy readies Vernestra if a base is damaged
                expect(context.player2).toHavePrompt('Distribute 3 indirect damage among targets for Vernestra Rwoh\'s gained ability from Guerilla Soldier');
                context.player2.setDistributeIndirectDamagePromptState(new Map([
                    [context.p2Base, 3]
                ]));

                expect(context.p2Base.damage).toBe(5);
                expect(context.vernestraRwoh.exhausted).toBeFalse();
                expect(context.getChatLogs(3)).toEqual([
                    'player1 uses Vernestra Rwoh\'s gained ability from Guerilla Soldier to deal 3 indirect damage to player2',
                    'player1 uses Vernestra Rwoh to deal 3 indirect damage to player2\'s base',
                    'player1 uses Vernestra Rwoh to ready Vernestra Rwoh'
                ]);
                expect(context.player2).toBeActivePlayer();
            });
        });

        describe('when Nightbrother plays her from the discard pile', function() {
            beforeEach(async function() {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        hand: ['nightbrother#mauls-gauntlet'],
                        discard: ['vernestra-rwoh#we-should-handle-this-ourselves', 'veteran-fleet-officer', 'youngling-padawan'],
                        deck: ['wampa']
                    },
                    player2: {}
                });
            });

            it('still pays her additional cost and copies the bottomed units\' "When Played" abilities', function() {
                const { context } = contextRef;

                // Nightbrother: "Play a unit from your discard pile. It costs 3 less and enters play ready."
                context.player1.clickCard(context.nightbrother);
                expect(context.player1).toHavePrompt('Choose a unit');
                context.player1.clickCard(context.vernestraRwoh);

                // Vernestra's additional play cost still resolves when she is played from the discard pile
                expect(context.player1).toHavePrompt('Put up to 2 units on the bottom of your deck');
                context.player1.clickCard(context.veteranFleetOfficer);
                context.player1.clickCard(context.younglingPadawan);
                context.player1.clickPrompt('Done');

                // Both copied "When Played" abilities fire as she enters play
                expect(context.player1).toHavePrompt('You have multiple triggers to resolve. Choose which to resolve first:');
                expect(context.player1).toHaveExactPromptButtons(['Create an X-Wing token', 'The Force is with you']);
                context.player1.clickPrompt('Create an X-Wing token');

                expect(context.vernestraRwoh).toBeInZone('groundArena');
                expect(context.veteranFleetOfficer).toBeInZone('deck');
                expect(context.younglingPadawan).toBeInZone('deck');
                expect(context.player1.findCardsByName('xwing').length).toBe(1);
                expect(context.player1.hasTheForce).toBe(true);
                expect(context.player2).toBeActivePlayer();
            });
        });
    });
});

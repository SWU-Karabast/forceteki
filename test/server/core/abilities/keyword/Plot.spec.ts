import { PlotRevealStatus } from '../../../../../server/game/core/Constants';

describe('Plot keyword', function() {
    integration(function(contextRef) {
        describe('When a leader is deployed', function() {
            it('should not allow enemy cards with Plot to be played when deploying friendly leader', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: 'cal-kestis#i-cant-keep-hiding',
                        resources: 10
                    },
                    player2: {
                        leader: 'chancellor-palpatine#how-liberty-dies',
                        resources: ['wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'dogmatic-shock-squad'],
                    }
                });

                const { context } = contextRef;

                context.player1.clickCard(context.calKestis);
                context.player1.clickPrompt('Deploy Cal Kestis');
                expect(context.calKestis).toBeInZone('groundArena');

                expect(context.player2).toBeActivePlayer();
            });

            it('a Plot upgrade may be played from resources', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: 'cal-kestis#i-cant-keep-hiding',
                        resources: ['sneaking-suspicion', 'wampa', 'wampa', 'wampa'],
                        deck: ['pyke-sentinel']
                    }
                });

                const { context } = contextRef;

                context.player1.clickCard(context.calKestis);
                context.player1.clickPrompt('Deploy Cal Kestis');
                context.player1.revealPlotCards([context.sneakingSuspicion]);
                expect(context.player1).toHavePassAbilityPrompt('Play Sneaking Suspicion using Plot');
                context.player1.clickPrompt('Trigger');
                expect(context.player1).toBeAbleToSelectExactly([context.calKestis]);
                context.player1.clickCard(context.calKestis);
                expect(context.sneakingSuspicion).toBeAttachedTo(context.calKestis);
                expect(context.player1.exhaustedResourceCount).toBe(2);
                expect(context.pykeSentinel).toBeInZone('resource');
                expect(context.player2).toBeActivePlayer();
                expect(context.getChatLogs(2)).toContain('player1 plays Sneaking Suspicion from their resource row, attaching it to Cal Kestis');
            });

            it('a Plot unit may be played from resources', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: 'iden-versio#inferno-squad-commander',
                        resources: ['dogmatic-shock-squad', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa'],
                        deck: ['pyke-sentinel']
                    }
                });

                const { context } = contextRef;

                context.player1.clickCard(context.idenVersio);
                context.player1.clickPrompt('Deploy Iden Versio');
                context.player1.revealPlotCards([context.dogmaticShockSquad]);
                context.player1.clickPrompt('Shielded');
                expect(context.player1).toHavePassAbilityPrompt('Play Dogmatic Shock Squad using Plot');
                context.player1.clickPrompt('Trigger');
                expect(context.dogmaticShockSquad).toBeInZone('groundArena');
                expect(context.player1.exhaustedResourceCount).toBe(6);
                expect(context.pykeSentinel).toBeInZone('resource');
                expect(context.player2).toBeActivePlayer();
            });

            it('a Plot event may be played from resources', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        base: 'kestro-city',
                        resources: ['topple-the-summit', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa'],
                        groundArena: ['atst'],
                        spaceArena: [{ card: 'cartel-spacer', damage: 1 }],
                        leader: 'boba-fett#daimyo'
                    },
                    player2: {
                        spaceArena: [{ card: 'alliance-xwing', damage: 1 }],
                        leader: { card: 'luke-skywalker#faithful-friend', deployed: true }
                    }
                });

                const { context } = contextRef;

                context.player1.clickCard(context.bobaFett);
                context.player1.clickPrompt('Deploy Boba Fett');
                context.player1.revealPlotCards([context.toppleTheSummit]);
                expect(context.player1).toHavePassAbilityPrompt('Play Topple The Summit using Plot');
                context.player1.clickPrompt('Trigger');

                expect(context.player2).toBeActivePlayer();
                expect(context.player1.exhaustedResourceCount).toBe(5);

                expect(context.atst.damage).toBe(0);
                expect(context.cartelSpacer).toBeInZone('discard');
                expect(context.bobaFett.damage).toBe(0);
                expect(context.allianceXwing).toBeInZone('discard');
                expect(context.lukeSkywalker.damage).toBe(0);
            });

            it('Plot should work even if there is no card to replace it with from the deck', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: 'cal-kestis#i-cant-keep-hiding',
                        resources: ['sneaking-suspicion', 'wampa', 'wampa', 'wampa'],
                        deck: []
                    }
                });

                const { context } = contextRef;

                context.player1.clickCard(context.calKestis);
                context.player1.clickPrompt('Deploy Cal Kestis');
                context.player1.revealPlotCards([context.sneakingSuspicion]);
                expect(context.player1).toHavePassAbilityPrompt('Play Sneaking Suspicion using Plot');
                context.player1.clickPrompt('Trigger');
                expect(context.player1).toBeAbleToSelectExactly([context.calKestis]);
                context.player1.clickCard(context.calKestis);
                expect(context.sneakingSuspicion).toBeAttachedTo(context.calKestis);
                expect(context.player1.exhaustedResourceCount).toBe(1);
                expect(context.player2).toBeActivePlayer();
            });

            it('a triggered Plot that cannot be paid should not resource a card', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: 'cal-kestis#i-cant-keep-hiding',
                        resources: [{ card: 'sneaking-suspicion', exhausted: true }, { card: 'wampa', exhausted: true }, { card: 'wampa', exhausted: true }, { card: 'wampa', exhausted: true }],
                        deck: ['pyke-sentinel']
                    }
                });

                const { context } = contextRef;

                context.player1.clickCard(context.calKestis);
                context.player1.clickPrompt('Deploy Cal Kestis');
                expect(context.player1.exhaustedResourceCount).toBe(4);
                expect(context.pykeSentinel).toBeInZone('deck');
                expect(context.player2).toBeActivePlayer();
            });

            it('a triggered Plot that cannot be played due to a Regional Governor should not be playable', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: 'cal-kestis#i-cant-keep-hiding',
                        resources: ['sneaking-suspicion', 'wampa', 'wampa', 'wampa'],
                        deck: ['pyke-sentinel']
                    },
                    player2: {
                        hand: ['regional-governor']
                    }
                });

                const { context } = contextRef;

                context.player1.passAction();
                context.player2.clickCard(context.regionalGovernor);
                context.player2.chooseListOption('Sneaking Suspicion');

                context.player1.clickCard(context.calKestis);
                context.player1.clickPrompt('Deploy Cal Kestis');
                expect(context.player1.exhaustedResourceCount).toBe(0);
                expect(context.sneakingSuspicion).toBeInZone('resource');
                expect(context.pykeSentinel).toBeInZone('deck');
                expect(context.player2).toBeActivePlayer();
            });

            it('a card named by Qira is affected by the cost increase when it cannot be played', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: 'cal-kestis#i-cant-keep-hiding',
                        resources: ['sneaking-suspicion', 'wampa', 'wampa', 'wampa'],
                        deck: ['pyke-sentinel']
                    },
                    player2: {
                        hand: ['qira#playing-her-part']
                    }
                });

                const { context } = contextRef;

                context.player1.passAction();
                context.player2.clickCard(context.qira);
                context.player2.chooseListOption('Sneaking Suspicion');

                context.player1.clickCard(context.calKestis);
                context.player1.clickPrompt('Deploy Cal Kestis');
                expect(context.player1.exhaustedResourceCount).toBe(0);
                expect(context.sneakingSuspicion).toBeInZone('resource');
                expect(context.pykeSentinel).toBeInZone('deck');
                expect(context.player2).toBeActivePlayer();
            });

            it('a card named by Qira is affected by the cost increase when it can be played', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: 'cal-kestis#i-cant-keep-hiding',
                        resources: ['sneaking-suspicion', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa'],
                        deck: ['pyke-sentinel']
                    },
                    player2: {
                        hand: ['qira#playing-her-part']
                    }
                });

                const { context } = contextRef;

                context.player1.passAction();
                context.player2.clickCard(context.qira);
                context.player2.chooseListOption('Sneaking Suspicion');

                context.player1.clickCard(context.calKestis);
                context.player1.clickPrompt('Deploy Cal Kestis');
                context.player1.revealPlotCards([context.sneakingSuspicion]);
                expect(context.player1).toHavePassAbilityPrompt('Play Sneaking Suspicion using Plot');
                context.player1.clickPrompt('Trigger');
                expect(context.player1).toBeAbleToSelectExactly([context.calKestis, context.qira]);
                context.player1.clickCard(context.calKestis);
                expect(context.sneakingSuspicion).toBeAttachedTo(context.calKestis);
                expect(context.player1.exhaustedResourceCount).toBe(5);
                expect(context.pykeSentinel).toBeInZone('resource');
                expect(context.player2).toBeActivePlayer();
            });

            it('should resolve triggers from each card as they are played', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: 'iden-versio#inferno-squad-commander',
                        resources: ['dogmatic-shock-squad', 'cad-bane#impressed-now', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa'],
                        deck: ['pyke-sentinel', 'moisture-farmer']
                    },
                    player2: {
                        groundArena: [{ card: 'battlefield-marine', damage: 1 }]
                    }
                });

                const { context } = contextRef;

                context.player1.clickCard(context.idenVersio);
                context.player1.clickPrompt('Deploy Iden Versio');
                context.player1.revealPlotCards([context.dogmaticShockSquad, context.cadBane]);
                expect(context.player1).toHaveExactPromptButtons(['Play Dogmatic Shock Squad using Plot', 'Play Cad Bane using Plot', 'Shielded']);

                // Resolve Cad Banea
                context.player1.clickPrompt('Play Cad Bane using Plot');
                expect(context.cadBane).toBeInZone('groundArena');
                expect(context.pykeSentinel).toBeInZone('resource');
                expect(context.player1).toHavePrompt('Defeat a unit with 2 or less remaining HP');
                context.player1.clickCard(context.battlefieldMarine);
                expect(context.battlefieldMarine).toBeInZone('discard');

                expect(context.player1).toHaveExactPromptButtons(['Play Dogmatic Shock Squad using Plot', 'Shielded']);
                context.player1.clickPrompt('Shielded');
                context.player1.clickPrompt('Trigger');
                expect(context.dogmaticShockSquad).toBeInZone('groundArena');
                expect(context.moistureFarmer).toBeInZone('resource');

                expect(context.player1.exhaustedResourceCount).toBe(11);

                expect(context.player2).toBeActivePlayer();
            });

            it('should interact properly with Krayt Dragon', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: 'iden-versio#inferno-squad-commander',
                        resources: ['dogmatic-shock-squad', 'cad-bane#impressed-now', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa'],
                        deck: ['pyke-sentinel', 'moisture-farmer']
                    },
                    player2: {
                        groundArena: [{ card: 'battlefield-marine', damage: 1 }, 'krayt-dragon']
                    }
                });

                const { context } = contextRef;

                context.player1.clickCard(context.idenVersio);
                context.player1.clickPrompt('Deploy Iden Versio');
                context.player1.revealPlotCards([context.dogmaticShockSquad, context.cadBane]);
                expect(context.player1).toHaveExactPromptButtons(['Play Dogmatic Shock Squad using Plot', 'Play Cad Bane using Plot', 'Shielded']);

                // Resolve Cad Banea
                context.player1.clickPrompt('Play Cad Bane using Plot');
                expect(context.cadBane).toBeInZone('groundArena');
                expect(context.pykeSentinel).toBeInZone('resource');

                // Because of Krayt, we have to choose resolution order
                context.player1.clickPrompt('You');
                expect(context.player1).toHavePrompt('Defeat a unit with 2 or less remaining HP');
                context.player1.clickCard(context.battlefieldMarine);
                expect(context.battlefieldMarine).toBeInZone('discard');

                expect(context.player2).toHavePrompt('Deal damage equal to that card\'s cost to their base or a ground unit they control');
                expect(context.player2).toBeAbleToSelectExactly([context.p1Base, context.cadBane, context.idenVersio]);
                context.player2.clickCard(context.p1Base);
                expect(context.p1Base.damage).toBe(5);

                expect(context.player1).toHaveExactPromptButtons(['Play Dogmatic Shock Squad using Plot', 'Shielded']);
                context.player1.clickPrompt('Shielded');
                context.player1.clickPrompt('Trigger');
                expect(context.dogmaticShockSquad).toBeInZone('groundArena');
                expect(context.moistureFarmer).toBeInZone('resource');

                expect(context.player1.exhaustedResourceCount).toBe(11);

                expect(context.player2).toHavePrompt('Deal damage equal to that card\'s cost to their base or a ground unit they control');
                expect(context.player2).toBeAbleToSelectExactly([context.p1Base, context.dogmaticShockSquad, context.cadBane, context.idenVersio]);
                context.player2.clickCard(context.p1Base);
                expect(context.p1Base.damage).toBe(11);

                expect(context.player2).toBeActivePlayer();
            });

            it('should be able to pass on Plot cards', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: 'iden-versio#inferno-squad-commander',
                        resources: ['dogmatic-shock-squad', 'cad-bane#impressed-now', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa'],
                        deck: ['pyke-sentinel', 'moisture-farmer']
                    },
                    player2: {
                        groundArena: [{ card: 'battlefield-marine', damage: 1 }]
                    }
                });

                const { context } = contextRef;

                context.player1.clickCard(context.idenVersio);
                context.player1.clickPrompt('Deploy Iden Versio');
                context.player1.revealPlotCards([context.dogmaticShockSquad, context.cadBane]);
                expect(context.player1).toHaveExactPromptButtons(['Play Dogmatic Shock Squad using Plot', 'Play Cad Bane using Plot', 'Shielded']);

                // Decline Cad Bane inline (Dogmatic + Shielded still share this window)
                context.player1.clickPass('Play Cad Bane using Plot');
                expect(context.cadBane).toBeInZone('resource');

                expect(context.player1).toHaveExactPromptButtons(['Play Dogmatic Shock Squad using Plot', 'Shielded']);
                // Shielded is non-optional so it resolves on click; Dogmatic is then the lone remaining
                // Plot trigger, resolved through the single-trigger interstitial.
                context.player1.clickPrompt('Shielded');
                context.player1.clickPrompt('Trigger');
                expect(context.dogmaticShockSquad).toBeInZone('groundArena');
                expect(context.pykeSentinel).toBeInZone('resource');

                expect(context.player1.exhaustedResourceCount).toBe(6);

                expect(context.player2).toBeActivePlayer();
            });

            it('and is deploying as a Pilot, Plot should work', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: 'luke-skywalker#hero-of-yavin',
                        base: 'chopper-base',
                        spaceArena: ['cartel-spacer'],
                        resources: ['sneaking-suspicion', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa'],
                        deck: ['pyke-sentinel']
                    }
                });

                const { context } = contextRef;

                context.player1.clickCard(context.lukeSkywalker);
                context.player1.clickPrompt('Deploy Luke Skywalker as a Pilot');
                context.player1.clickCard(context.cartelSpacer);
                expect(context.lukeSkywalker).toBeAttachedTo(context.cartelSpacer);
                context.player1.revealPlotCards([context.sneakingSuspicion]);
                expect(context.player1).toHavePassAbilityPrompt('Play Sneaking Suspicion using Plot');
                context.player1.clickPrompt('Trigger');
                expect(context.player1).toBeAbleToSelectExactly([context.cartelSpacer]);
                context.player1.clickCard(context.cartelSpacer);
                expect(context.sneakingSuspicion).toBeAttachedTo(context.cartelSpacer);
                expect(context.player1.exhaustedResourceCount).toBe(2);
                expect(context.pykeSentinel).toBeInZone('resource');
                expect(context.player2).toBeActivePlayer();
            });

            it('friendly resources that are owned by the opponent should be playable using Plot', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: 'cal-kestis#i-cant-keep-hiding',
                        base: 'chopper-base',
                        resources: [
                            'dj#blatant-thief',
                            'wampa',
                            'moment-of-peace',
                            'battlefield-marine',
                            'collections-starhopper',
                            'resilient',
                            'mercenary-company',
                            'atst',
                            'atst',
                            'atst',
                            'atst',
                            'atst',
                            'atst',
                            'atst',
                            'atst',
                            'atst',
                        ],
                        deck: ['moisture-farmer', 'pyke-sentinel']
                    },
                    player2: {
                        resources: ['topple-the-summit'],
                    },
                });

                const { context } = contextRef;

                context.player1.clickCard(context.dj);
                expect(context.toppleTheSummit).toBeInZone('resource', context.player1);
                expect(context.moistureFarmer).toBeInZone('resource');
                expect(context.player1.exhaustedResourceCount).toBe(7);

                context.player2.passAction();

                context.player1.clickCard(context.calKestis);
                context.player1.clickPrompt('Deploy Cal Kestis');
                context.player1.revealPlotCards([context.toppleTheSummit]);
                expect(context.player1).toHavePassAbilityPrompt('Play Topple The Summit using Plot');
                context.player1.clickPrompt('Trigger');
                expect(context.player1.exhaustedResourceCount).toBe(14); // 5 + penalty
                expect(context.pykeSentinel).toBeInZone('resource');
                expect(context.player2).toBeActivePlayer();
            });
        });

        describe('When a leader is deployed, the deploying player chooses which cards with Plot to reveal', function() {
            const revealPrompt = 'Choose cards to reveal. Cards not revealed cannot be played with Plot.';

            it('from every card with Plot in their resources, while the opponent waits; only the revealed cards can then be played using Plot', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: 'iden-versio#inferno-squad-commander',
                        resources: ['dogmatic-shock-squad', 'sneaking-suspicion', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa'],
                        deck: ['pyke-sentinel']
                    },
                    player2: {
                        resources: ['cad-bane#impressed-now', 'wampa']
                    }
                });

                const { context } = contextRef;

                context.player1.clickCard(context.idenVersio);
                context.player1.clickPrompt('Deploy Iden Versio');

                expect(context.player1).toHavePrompt('Reveal Cards for Plot');
                expect(context.player1).toHavePrompt(revealPrompt);
                expect(context.player1).toHaveExactSelectableDisplayPromptCards([context.dogmaticShockSquad, context.sneakingSuspicion]);
                expect(context.player1).toHaveExactPromptButtons(['Reveal None', 'Reveal All']);
                expect(context.player2).toHavePrompt('Waiting for opponent');

                context.player1.clickCardInDisplayCardPrompt(context.dogmaticShockSquad);
                expect(context.player1).toHaveExactDisplayPromptCards({
                    selected: [context.dogmaticShockSquad],
                    selectable: [context.sneakingSuspicion]
                });
                expect(context.player1).toHaveExactPromptButtons(['Reveal', 'Reveal All']);
                context.player1.clickPrompt('Reveal');

                expect(context.player2).toHavePrompt('Cards Revealed for Plot');
                expect(context.player2).toHavePrompt('Your opponent has revealed cards with the Plot keyword. They may now choose to play these cards using Plot.');
                expect(context.player2).toHaveExactViewableDisplayPromptCards([context.dogmaticShockSquad]);
                expect(context.getChatLogs(1)[0]).toContain('player1 reveals Dogmatic Shock Squad to play using Plot');
                context.player2.clickDone();

                expect(context.player1).toHaveExactPromptButtons(['Play Dogmatic Shock Squad using Plot', 'Shielded']);
                context.player1.clickPrompt('Shielded');
                context.player1.clickPrompt('Trigger');

                expect(context.dogmaticShockSquad).toBeInZone('groundArena');
                expect(context.pykeSentinel).toBeInZone('resource');
                expect(context.sneakingSuspicion).toBeInZone('resource');
                expect(context.player2).toBeActivePlayer();
            });

            it('and can reveal all of them at once, each of which may still be passed', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: 'cal-kestis#i-cant-keep-hiding',
                        resources: ['sneaking-suspicion', 'dogmatic-shock-squad', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa'],
                        deck: ['pyke-sentinel']
                    }
                });

                const { context } = contextRef;

                context.player1.clickCard(context.calKestis);
                context.player1.clickPrompt('Deploy Cal Kestis');
                context.player1.clickPrompt('Reveal All');

                expect(context.player2).toHaveExactViewableDisplayPromptCards([context.sneakingSuspicion, context.dogmaticShockSquad]);
                expect(context.getChatLogs(1)[0]).toContain('player1 reveals Sneaking Suspicion and Dogmatic Shock Squad to play using Plot');
                context.player2.clickDone();

                expect(context.player1).toHaveExactPromptButtons(['Play Sneaking Suspicion using Plot', 'Play Dogmatic Shock Squad using Plot']);
                context.player1.clickPass('Play Sneaking Suspicion using Plot');
                context.player1.clickPrompt('Pass');

                expect(context.sneakingSuspicion).toBeInZone('resource');
                expect(context.dogmaticShockSquad).toBeInZone('resource');
                expect(context.pykeSentinel).toBeInZone('deck');
                expect(context.player1.exhaustedResourceCount).toBe(0);
                expect(context.player2).toBeActivePlayer();
            });

            it('and can reveal none of them, after which none can be played using Plot', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: 'cal-kestis#i-cant-keep-hiding',
                        resources: ['sneaking-suspicion', 'wampa', 'wampa', 'wampa'],
                        deck: ['pyke-sentinel']
                    }
                });

                const { context } = contextRef;

                context.player1.clickCard(context.calKestis);
                context.player1.clickPrompt('Deploy Cal Kestis');
                context.player1.clickPrompt('Reveal None');

                expect(context.getChatLogs(1)[0]).not.toContain('reveals');
                expect(context.sneakingSuspicion).toBeInZone('resource');
                expect(context.pykeSentinel).toBeInZone('deck');
                expect(context.player1.exhaustedResourceCount).toBe(0);
                expect(context.player2).toBeActivePlayer();
            });

            it('and confirms the choice even when there is only one card to choose', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: 'cal-kestis#i-cant-keep-hiding',
                        resources: ['sneaking-suspicion', 'wampa', 'wampa', 'wampa'],
                        deck: ['pyke-sentinel']
                    }
                });

                const { context } = contextRef;

                context.player1.clickCard(context.calKestis);
                context.player1.clickPrompt('Deploy Cal Kestis');
                expect(context.player1).toHaveExactSelectableDisplayPromptCards([context.sneakingSuspicion]);
                expect(context.player1).toHaveExactPromptButtons(['Reveal None', 'Reveal All']);

                context.player1.clickCardInDisplayCardPrompt(context.sneakingSuspicion);
                expect(context.player1).toHaveExactDisplayPromptCards({ selected: [context.sneakingSuspicion] });
                expect(context.player1).toHaveExactPromptButtons(['Reveal', 'Reveal All']);

                context.player1.clickCardInDisplayCardPrompt(context.sneakingSuspicion);
                expect(context.player1).toHaveExactSelectableDisplayPromptCards([context.sneakingSuspicion]);
                expect(context.player1).toHaveExactPromptButtons(['Reveal None', 'Reveal All']);

                context.player1.clickCardInDisplayCardPrompt(context.sneakingSuspicion);
                context.player1.clickPrompt('Reveal');
                expect(context.player2).toHaveExactViewableDisplayPromptCards([context.sneakingSuspicion]);
                context.player2.clickDone();

                expect(context.player1).toHavePassAbilityPrompt('Play Sneaking Suspicion using Plot');
                context.player1.clickPrompt('Trigger');
                context.player1.clickCard(context.calKestis);
                expect(context.sneakingSuspicion).toBeAttachedTo(context.calKestis);
                expect(context.player2).toBeActivePlayer();
            });

            it('but not a card with Plot put into their resources while they play another using Plot', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: 'cal-kestis#i-cant-keep-hiding',
                        resources: ['sneaking-suspicion', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa'],
                        deck: ['dogmatic-shock-squad']
                    }
                });

                const { context } = contextRef;

                context.player1.clickCard(context.calKestis);
                context.player1.clickPrompt('Deploy Cal Kestis');
                expect(context.player1).toHaveExactSelectableDisplayPromptCards([context.sneakingSuspicion]);
                context.player1.revealPlotCards([context.sneakingSuspicion]);

                context.player1.clickPrompt('Trigger');
                context.player1.clickCard(context.calKestis);
                expect(context.sneakingSuspicion).toBeAttachedTo(context.calKestis);
                expect(context.dogmaticShockSquad).toBeInZone('resource');

                expect(context.player2).toBeActivePlayer();
            });
        });

        describe('A card revealed to be played using Plot is sent to every participant in its controller\'s resources', function() {
            /** What a participant is sent of resources they may not see */
            const hiddenCards = (count: number) => Array(count).fill({ name: undefined, revealedForPlot: undefined });

            const wampas = (count: number) => Array(count).fill({ name: 'Wampa', revealedForPlot: undefined });

            // deploying Iden Versio also triggers her Shielded, so the deploy has a trigger left once the cards with Plot are done
            const boardWithPlotCards = () => ({
                phase: 'action' as const,
                player1: {
                    leader: 'iden-versio#inferno-squad-commander',
                    resources: ['dogmatic-shock-squad', 'cad-bane#impressed-now', 'sneaking-suspicion', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa'],
                    deck: ['pyke-sentinel', 'moisture-farmer']
                },
                player2: {
                    groundArena: [{ card: 'battlefield-marine', damage: 1 }]
                }
            });

            it('face up from the moment it is revealed, while a card with Plot left unrevealed stays hidden', async function () {
                await contextRef.setupTestAsync(boardWithPlotCards());

                const { context } = contextRef;

                expect(context.player1.resourcesSentTo(context.player2.id)).toEqual(hiddenCards(16));

                context.player1.clickCard(context.idenVersio);
                context.player1.clickPrompt('Deploy Iden Versio');

                // nothing is revealed while player1 chooses
                context.player1.clickCardInDisplayCardPrompt(context.dogmaticShockSquad);
                expect(context.player1.resourcesSentTo(context.player2.id)).toEqual(hiddenCards(16));
                expect(context.player1.resourcesSentTo('spectator')).toEqual(hiddenCards(16));

                context.player1.clickCardInDisplayCardPrompt(context.cadBane);
                context.player1.clickPrompt('Reveal');

                const revealedAmongHiddenCards = jasmine.arrayWithExactContents([
                    { name: 'Dogmatic Shock Squad', revealedForPlot: PlotRevealStatus.Pending },
                    { name: 'Cad Bane', revealedForPlot: PlotRevealStatus.Pending },
                    ...hiddenCards(14),
                ]);
                const revealedAmongOwnCards = jasmine.arrayWithExactContents([
                    { name: 'Dogmatic Shock Squad', revealedForPlot: PlotRevealStatus.Pending },
                    { name: 'Cad Bane', revealedForPlot: PlotRevealStatus.Pending },
                    { name: 'Sneaking Suspicion', revealedForPlot: undefined },
                    ...wampas(13),
                ]);

                // while player2 looks at the revealed cards
                expect(context.player2).toHavePrompt('Cards Revealed for Plot');
                expect(context.player1.resourcesSentTo(context.player2.id)).toEqual(revealedAmongHiddenCards);
                expect(context.player1.resourcesSentTo('spectator')).toEqual(revealedAmongHiddenCards);
                expect(context.player1.resourcesSentTo(context.player1.id)).toEqual(revealedAmongOwnCards);

                // and while player1 decides which of them to play
                context.player2.clickDone();
                expect(context.player1).toHaveExactPromptButtons(['Play Dogmatic Shock Squad using Plot', 'Play Cad Bane using Plot', 'Shielded']);
                expect(context.player1.resourcesSentTo(context.player2.id)).toEqual(revealedAmongHiddenCards);
                expect(context.player1.resourcesSentTo('spectator')).toEqual(revealedAmongHiddenCards);
                expect(context.player1.resourcesSentTo(context.player1.id)).toEqual(revealedAmongOwnCards);

                // player2's own resources are not player1's to see
                expect(context.player2.resourcesSentTo(context.player1.id)).toEqual(hiddenCards(context.player2.resources.length));

                context.player1.clickPass('Play Dogmatic Shock Squad using Plot');
                context.player1.clickPass('Play Cad Bane using Plot');
                expect(context.player2).toBeActivePlayer();
            });

            it('until the triggers of the deploy are all done: marked as passed once it is passed on, and a resource no longer once it is played', async function () {
                await contextRef.setupTestAsync(boardWithPlotCards());

                const { context } = contextRef;

                context.player1.clickCard(context.idenVersio);
                context.player1.clickPrompt('Deploy Iden Versio');
                context.player1.revealPlotCards([context.dogmaticShockSquad, context.cadBane]);

                context.player1.clickPass('Play Dogmatic Shock Squad using Plot');
                expect(context.player1).toHaveExactPromptButtons(['Play Cad Bane using Plot', 'Shielded']);

                const onePassedOnePending = jasmine.arrayWithExactContents([
                    { name: 'Dogmatic Shock Squad', revealedForPlot: PlotRevealStatus.Passed },
                    { name: 'Cad Bane', revealedForPlot: PlotRevealStatus.Pending },
                    ...hiddenCards(14),
                ]);
                expect(context.player1.resourcesSentTo(context.player2.id)).toEqual(onePassedOnePending);
                expect(context.player1.resourcesSentTo('spectator')).toEqual(onePassedOnePending);

                // Cad Bane's ability resolves before the triggers of the deploy that are left, so the deploy is not done
                context.player1.clickPrompt('Play Cad Bane using Plot');
                expect(context.cadBane).toBeInZone('groundArena');
                expect(context.pykeSentinel).toBeInZone('resource');
                expect(context.player1).toHavePrompt('Defeat a unit with 2 or less remaining HP');

                // the card that replaced Cad Bane is hidden like any other resource
                const onePassed = jasmine.arrayWithExactContents([
                    { name: 'Dogmatic Shock Squad', revealedForPlot: PlotRevealStatus.Passed },
                    ...hiddenCards(15),
                ]);
                expect(context.player1.resourcesSentTo(context.player2.id)).toEqual(onePassed);
                expect(context.player1.resourcesSentTo('spectator')).toEqual(onePassed);
                expect(context.player1.resourcesSentTo(context.player1.id)).toEqual(jasmine.arrayWithExactContents([
                    { name: 'Dogmatic Shock Squad', revealedForPlot: PlotRevealStatus.Passed },
                    { name: 'Sneaking Suspicion', revealedForPlot: undefined },
                    { name: 'Pyke Sentinel', revealedForPlot: undefined },
                    ...wampas(13),
                ]));

                // once the deploy is done nothing is revealed any more
                context.player1.clickCard(context.battlefieldMarine);
                expect(context.player2).toBeActivePlayer();
                expect(context.player1.resourcesSentTo(context.player2.id)).toEqual(hiddenCards(16));
                expect(context.player1.resourcesSentTo('spectator')).toEqual(hiddenCards(16));
                expect(context.player1.resourcesSentTo(context.player1.id)).toEqual(jasmine.arrayWithExactContents([
                    { name: 'Dogmatic Shock Squad', revealedForPlot: undefined },
                    { name: 'Sneaking Suspicion', revealedForPlot: undefined },
                    { name: 'Pyke Sentinel', revealedForPlot: undefined },
                    ...wampas(13),
                ]));
            });
        });

        describe('When a leader is deployed by a player who has no card they can play using Plot', function() {
            it('the player is shown a pause they can skip, while the opponent waits as they would for the choice of cards to reveal', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    autoSkipPlotPause: false,
                    player1: {
                        leader: 'cal-kestis#i-cant-keep-hiding',
                        resources: 4
                    },
                    player2: {
                        resources: ['sneaking-suspicion', 'wampa']
                    }
                });

                const { context } = contextRef;

                context.player1.clickCard(context.calKestis);
                context.player1.clickPrompt('Deploy Cal Kestis');

                expect(context.player1).toHavePrompt('Pausing for Plot');
                expect(context.player1).toHaveExactPromptButtons(['Skip']);
                expect(context.player2).toHavePrompt('Waiting for opponent');

                context.player1.clickPrompt('Skip');
                expect(context.calKestis).toBeInZone('groundArena');
                expect(context.player2).toBeActivePlayer();
            });

            it('because the cards with Plot in their resources can\'t be paid for, the player is shown the same pause', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    autoSkipPlotPause: false,
                    player1: {
                        leader: 'cal-kestis#i-cant-keep-hiding',
                        resources: [{ card: 'sneaking-suspicion', exhausted: true }, { card: 'wampa', exhausted: true }, { card: 'wampa', exhausted: true }, { card: 'wampa', exhausted: true }],
                        deck: ['pyke-sentinel']
                    }
                });

                const { context } = contextRef;

                context.player1.clickCard(context.calKestis);
                context.player1.clickPrompt('Deploy Cal Kestis');

                expect(context.player1).toHavePrompt('Pausing for Plot');
                expect(context.player2).toHavePrompt('Waiting for opponent');

                context.player1.clickPrompt('Skip');
                expect(context.sneakingSuspicion).toBeInZone('resource');
                expect(context.player2).toBeActivePlayer();
            });
        });

        it('Plot cards should not be playable directly from the resource row', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    leader: 'cal-kestis#i-cant-keep-hiding',
                    resources: ['wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'tala-durith#i-can-get-you-inside'],
                },
                player2: {
                    leader: 'iden-versio#inferno-squad-commander',
                    resources: 10
                },
            });

            const { context } = contextRef;

            expect(context.player1).toBeAbleToSelectExactly([context.calKestis]);
            expect(context.talaDurith).not.toHaveAvailableActionWhenClickedBy(context.player1);
            context.player1.passAction();

            expect(context.player2).toBeAbleToSelectExactly([context.idenVersio]);
            expect(context.talaDurith).not.toHaveAvailableActionWhenClickedBy(context.player2);
        });

        it('Plot should work with Trench multi-deploy', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    leader: 'admiral-trench#chkchkchkchk',
                    base: 'kestro-city',
                    resources: ['dogmatic-shock-squad', 'cad-bane#impressed-now', 'topple-the-summit', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa'],
                    deck: []
                },
                player2: {
                    groundArena: [{ card: 'battlefield-marine', damage: 1 }],
                    hand: ['rivals-fall', 'takedown']
                }
            });

            const { context } = contextRef;

            context.player1.clickCard(context.admiralTrench);
            context.player1.clickPrompt('Deploy Admiral Trench');
            expect(context.player1.exhaustedResourceCount).toBe(3);
            context.player1.revealPlotCards([context.dogmaticShockSquad, context.cadBane, context.toppleTheSummit]);
            expect(context.player1).toHaveExactPromptButtons(['Play Dogmatic Shock Squad using Plot', 'Play Cad Bane using Plot', 'Play Topple the Summit using Plot',
                'Reveal the top 4 cards of your deck. An opponent discards 2 of them. Draw 1 of the remaining cards and discard the other']);

            // Resolve Topple the Summit
            context.player1.clickPrompt('Play Topple the Summit using Plot');
            expect(context.player1.exhaustedResourceCount).toBe(7); // This is one less than normal because the Topple the Summit was not replaced due to the empty deck
            expect(context.battlefieldMarine).toBeInZone('discard');

            // Decline Cad Bane inline (still a multi-trigger window with Dogmatic + Trench's reveal)
            context.player1.clickPass('Play Cad Bane using Plot');
            expect(context.cadBane).toBeInZone('resource');

            // Decline Dogmatic Shock Squad inline (Dogmatic + Trench's reveal still share the window)
            context.player1.clickPass('Play Dogmatic Shock Squad using Plot');

            expect(context.player2).toBeActivePlayer();
            context.player2.clickCard(context.rivalsFall);
            context.player2.clickCard(context.admiralTrench);

            context.moveToNextActionPhase();

            // Deploy Trench again to verify unplayed Plots work
            context.player1.clickCard(context.admiralTrench);
            context.player1.clickPrompt('Deploy Admiral Trench');
            expect(context.player1.exhaustedResourceCount).toBe(3);
            context.player1.revealPlotCards([context.dogmaticShockSquad, context.cadBane]);
            expect(context.player1).toHaveExactPromptButtons(['Play Dogmatic Shock Squad using Plot', 'Play Cad Bane using Plot',
                'Reveal the top 4 cards of your deck. An opponent discards 2 of them. Draw 1 of the remaining cards and discard the other']);

            // Decline Cad Bane inline (Dogmatic + Trench's reveal still share the window)
            context.player1.clickPass('Play Cad Bane using Plot');
            expect(context.cadBane).toBeInZone('resource');

            // Play Dogmatic Shock Squad inline (still a multi-trigger window with Trench's reveal)
            context.player1.clickPrompt('Play Dogmatic Shock Squad using Plot');
            expect(context.dogmaticShockSquad).toBeInZone('groundArena');
            expect(context.player1.exhaustedResourceCount).toBe(10); // This is one less than normal because the Dogmatic Shock Squad was not replaced due to the empty deck

            expect(context.player2).toBeActivePlayer();
        });

        it('Plot should not be triggered by a leader that flips but does not Deploy', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    leader: 'chancellor-palpatine#playing-both-sides',
                    groundArena: ['battlefield-marine'],
                    resources: ['sneaking-suspicion', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa'],
                },
                player2: {
                    hand: ['takedown']
                }
            });

            const { context } = contextRef;

            context.player1.passAction();
            context.player2.clickCard(context.takedown);
            context.player2.clickCard(context.battlefieldMarine);

            // Check that Palpatine healed, drew, and flipped
            context.player1.clickCard(context.chancellorPalpatine);
            expect(context.chancellorPalpatine.exhausted).toBe(true);
            expect(context.chancellorPalpatine.onStartingSide).toBe(false);

            expect(context.player2).toBeActivePlayer();
        });

        it('Plot should not be triggered by a leader that attaches but does not Deploy', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    leader: 'poe-dameron#i-can-fly-anything',
                    spaceArena: [{ card: 'cartel-spacer', upgrades: ['r2d2#artooooooooo'] }, 'tie-bomber'],
                    groundArena: ['reinforcement-walker'],
                    resources: ['sneaking-suspicion', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa', 'wampa'],
                },
                player2: {
                    groundArena: ['atst'],
                }
            });

            const { context } = contextRef;

            context.player1.clickCard(context.poeDameron);
            context.player1.clickPrompt('Flip Poe Dameron and attach him as an upgrade to a friendly Vehicle unit without a Pilot on it');

            expect(context.player1).not.toHaveChooseNothingButton();
            expect(context.player1).toBeAbleToSelectExactly([context.reinforcementWalker, context.tieBomber]);

            context.player1.clickCard(context.reinforcementWalker);

            expect(context.reinforcementWalker).toHaveExactUpgradeNames(['poe-dameron#i-can-fly-anything']);

            expect(context.player2).toBeActivePlayer();
        });
    });
});

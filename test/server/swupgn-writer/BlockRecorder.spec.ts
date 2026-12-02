import type { BlockRecord, SwuRecord } from '@swupgn/format';
import { validate } from '@swupgn/format/validate';
import { redact } from '@swupgn/format/writer';
import type { Card } from '../../../server/game/core/card/Card';
import type { SwuPgnFileView, SwuPgnWriter } from '../../../server/game/core/swupgn/SwuPgnWriter';

describe('SWU-PGN blocks', function() {
    const views: SwuPgnFileView[] = ['full', 1, 2, 'public'];

    /** The game's writer, writing blocks from here on whatever mode it was built in. */
    function blockWriterOf(contextRef: SwuTestContextRef): SwuPgnWriter {
        const writer = contextRef.context.game.swuPgnWriter;
        expect(writer).withContext('the game has a writer')
            .not.toBeNull();
        writer.enableBlocks();
        return writer;
    }

    function blocksOf(records: readonly SwuRecord[], kind?: string): BlockRecord[] {
        return records.filter((record): record is BlockRecord => record.t === 'block' && (kind === undefined || record.kind === kind));
    }

    /** Every view validates, the block ids rise, each parent is an earlier block, and no block was left out. */
    function expectSound(writer: SwuPgnWriter): void {
        expect(writer.errors).withContext('writer errors')
            .toBe(0);
        expect(writer.blocksDropped).withContext('blocks left out')
            .toBe(0);
        for (const view of views) {
            const report = validate(writer.fileFor(view));
            expect(report.issues.map((issue) => `${issue.code}: ${issue.message}`)).withContext(`issues of the ${view} file`)
                .toEqual([]);
        }
        const written = blocksOf(writer.records);
        const ids = written.map((block) => block.id);
        expect(ids).withContext('block ids')
            .toEqual(ids.map((_, i) => i + 1));
        for (const block of written) {
            if (block.parent !== undefined) {
                expect(block.parent).withContext(`parent of block ${block.id}`)
                    .toBeLessThan(block.id);
            }
        }
    }

    integration(function(contextRef) {
        let writer: SwuPgnWriter;

        function idOf(card: Card): number {
            const id = writer.boardProjector.entityIdOf(card);
            expect(id).withContext(`entity of ${card.internalName}`)
                .toBeDefined();
            return id;
        }

        function blocks(kind?: string): BlockRecord[] {
            return blocksOf(writer.records, kind);
        }

        /** The power the board holds for the card. */
        function powerOf(card: Card): unknown {
            const attributes: Record<string, unknown> = writer.currentBoard().entities[String(idOf(card))].a;
            return attributes.power;
        }

        function only(kind: string): BlockRecord {
            const found = blocks(kind);
            expect(found.length).withContext(`${kind} blocks: ${JSON.stringify(found)}`)
                .toBe(1);
            return found[0];
        }

        /** Where the record that moves this entity to `zone` stands among the records. */
        function moveTo(id: number, zone: string): number {
            return writer.records.findIndex((record) => record.t === 'set' && record.e === id && record.zone === zone);
        }

        afterEach(function () {
            expectSound(writer);
        });

        it('writes a played event and the damage it deals as its child, after the record that shows the card', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: { hand: ['daring-raid'] },
                player2: { groundArena: ['wampa'] }
            });
            const { context } = contextRef;
            writer = blockWriterOf(contextRef);

            context.player1.clickCard(context.daringRaid);
            context.player1.clickCard(context.wampa);

            const raid = idOf(context.daringRaid);
            const play = only('play');
            expect(play).toEqual(jasmine.objectContaining({ p: 1, src: raid, amount: 1 }));
            expect(play.parent).toBeUndefined();
            expect(play.via).toBeUndefined();
            expect(only('damage')).toEqual(jasmine.objectContaining({ p: 1, src: raid, targets: [idOf(context.wampa)], amount: 2, parent: play.id }));
            // W-66: the card left a hand for a public zone, so its block follows the move and keeps its name in every view
            expect(moveTo(raid, 'discard')).toBeGreaterThan(-1);
            expect(writer.records.indexOf(play)).toBeGreaterThan(moveTo(raid, 'discard'));
            expect(blocksOf(redact(writer.fullFile(), 2).records, 'play')[0].src).toBeDefined();
        });

        it('writes a When Played trigger as a child of the play, and its draw as a child of the trigger', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: { hand: ['patrolling-vwing'] }
            });
            const { context } = contextRef;
            writer = blockWriterOf(contextRef);

            context.player1.clickCard(context.patrollingVwing);

            const vwing = idOf(context.patrollingVwing);
            const play = only('play');
            const trigger = only('trigger');
            expect(trigger).toEqual(jasmine.objectContaining({ p: 1, src: vwing, parent: play.id, text: 'When Played' }));
            expect(trigger.ability).toContain('patrolling-vwing');
            const draw = only('draw');
            expect(draw).toEqual(jasmine.objectContaining({ p: 1, src: vwing, amount: 1, parent: trigger.id }));
            expect(draw.targets.length).toBe(1);
            // the drawn card is hidden from the other seat: its view keeps the draw and drops the name
            const seen = blocksOf(redact(writer.fullFile(), 2).records, 'draw')[0];
            expect(seen.amount).toBe(1);
            expect(seen.targets).toBeUndefined();
        });

        it('writes an attack, its combat damage as one group, and the defeat it causes', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: { groundArena: ['battlefield-marine'] },
                player2: { groundArena: ['pyke-sentinel'] }
            });
            const { context } = contextRef;
            writer = blockWriterOf(contextRef);
            const marine = idOf(context.battlefieldMarine);
            const sentinel = idOf(context.pykeSentinel);

            context.player1.clickCard(context.battlefieldMarine);
            context.player1.clickCard(context.pykeSentinel);

            const attack = only('attack');
            expect(attack).toEqual(jasmine.objectContaining({ p: 1, src: marine, targets: [sentinel] }));
            const damage = blocks('damage');
            expect(damage.length).toBe(2);
            expect(damage).toContain(jasmine.objectContaining({ p: 1, src: marine, targets: [sentinel], amount: 3, how: 'combat', parent: attack.id }));
            expect(damage).toContain(jasmine.objectContaining({ p: 2, src: sentinel, targets: [marine], amount: 2, how: 'combat', parent: attack.id }));
            expect(damage[0].group).toBeDefined();
            expect(damage[0].group).toBe(damage[1].group);
            expect(only('defeat')).toEqual(jasmine.objectContaining({ p: 1, src: marine, targets: [sentinel], how: 'damage' }));
        });

        it('names a card returned to a hand before the record that hides it', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: { hand: ['waylay'] },
                player2: { groundArena: ['wampa'] }
            });
            const { context } = contextRef;
            writer = blockWriterOf(contextRef);
            const wampa = idOf(context.wampa);

            context.player1.clickCard(context.waylay);
            context.player1.clickCard(context.wampa);

            const back = only('return');
            expect(back).toEqual(jasmine.objectContaining({ p: 2, src: idOf(context.waylay), targets: [wampa], amount: 1, parent: only('play').id }));
            expect(moveTo(wampa, 'hand')).toBeGreaterThan(-1);
            expect(writer.records.indexOf(back)).toBeLessThan(moveTo(wampa, 'hand'));
            // both seats saw which card went back
            expect(blocksOf(redact(writer.fullFile(), 1).records, 'return')[0].targets).toEqual([jasmine.any(Number)]);
            expect(blocksOf(redact(writer.fullFile(), 'public').records, 'return')[0].targets).toEqual([jasmine.any(Number)]);
        });

        it('writes a pass, the initiative taken, and the regroup phase with both seats\' draws in one group', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: { hand: ['wampa'] },
                player2: { hand: ['atst'] }
            });
            const { context } = contextRef;
            writer = blockWriterOf(contextRef);

            context.player1.passAction();
            context.player2.claimInitiative();
            expect(only('pass')).toEqual(jasmine.objectContaining({ p: 1 }));
            expect(only('initiative')).toEqual(jasmine.objectContaining({ p: 2 }));

            // both seats have passed: the regroup phase draws, then asks each seat what to resource
            context.player1.clickDone();
            context.player2.clickDone();
            expect(context.game.currentPhase).toBe('action');

            const regroup = only('regroup');
            const draws = blocks('draw');
            expect(draws.map((draw) => draw.p).sort()).toEqual([1, 2]);
            expect(draws.every((draw) => draw.amount === 2 && draw.src === undefined)).toBeTrue();
            expect(draws[0].group).toBeDefined();
            expect(draws[0].group).toBe(draws[1].group);
            expect(writer.records.indexOf(draws[0])).toBeGreaterThan(writer.records.indexOf(regroup));
        });

        it('writes a token created, and names a defeated token before the record that removes it', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: { hand: ['battle-droid-escort'] },
                player2: { groundArena: ['wampa'] }
            });
            const { context } = contextRef;
            writer = blockWriterOf(contextRef);

            context.player1.clickCard(context.battleDroidEscort);
            const droid = context.player1.findCardByName('battle-droid');
            const droidId = idOf(droid);
            const token = only('token');
            expect(token).toEqual(jasmine.objectContaining({ p: 1, src: idOf(context.battleDroidEscort), targets: [droidId], amount: 1, parent: only('trigger').id }));

            context.player2.clickCard(context.wampa);
            context.player2.clickCard(droid);

            const defeat = only('defeat');
            expect(defeat).toEqual(jasmine.objectContaining({ p: 2, targets: [droidId], how: 'damage' }));
            const removed = writer.records.findIndex((record) => record.t === 'remove' && record.e === droidId);
            expect(removed).toBeGreaterThan(-1);
            expect(writer.records.indexOf(defeat)).toBeLessThan(removed);
        });

        it('writes damage a Shield prevents as a block of amount 0, with the Shield\'s defeat as its child', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: { hand: ['daring-raid'] },
                player2: { groundArena: [{ card: 'wampa', upgrades: ['shield'] }] }
            });
            const { context } = contextRef;
            writer = blockWriterOf(contextRef);
            const shield = idOf(context.shield);

            context.player1.clickCard(context.daringRaid);
            context.player1.clickCard(context.wampa);

            const damage = only('damage');
            expect(damage).toEqual(jasmine.objectContaining({ targets: [idOf(context.wampa)], amount: 0 }));
            expect(only('defeat')).toEqual(jasmine.objectContaining({ targets: [shield], parent: damage.id }));
            expect(context.wampa.damage).toBe(0);
        });

        it('writes a search with the cards looked at and the card chosen, once it is chosen', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hand: ['recruit'],
                    deck: ['viper-probe-droid', 'confiscate', 'i-am-your-father', 'surprise-strike', 'vanquish', 'cell-block-guard', 'tie-advanced']
                }
            });
            const { context } = contextRef;
            writer = blockWriterOf(contextRef);

            context.player1.clickCard(context.recruit);
            expect(blocks('search').length).withContext('before the choice')
                .toBe(0);
            context.player1.clickCardInDisplayCardPrompt(context.viperProbeDroid);
            context.player2.clickDone();

            const search = only('search');
            expect(search).toEqual(jasmine.objectContaining({ p: 1, src: idOf(context.recruit), amount: 5 }));
            expect(search.options.length).toBe(5);
            expect(search.targets.length).toBe(1);
            expect(search.options).toContain(search.targets[0]);
            expect(context.viperProbeDroid).toBeInZone('hand');
        });

        it('writes a named card as a name block whose text every view keeps', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: { hand: ['regional-governor'] }
            });
            const { context } = contextRef;
            writer = blockWriterOf(contextRef);

            context.player1.clickCard(context.regionalGovernor);
            context.player1.chooseListOption('Millennium Falcon');

            expect(only('name')).toEqual(jasmine.objectContaining({ p: 1, src: idOf(context.regionalGovernor), text: 'Millennium Falcon' }));
            expect(blocksOf(redact(writer.fullFile(), 'public').records, 'name')[0].text).toBe('Millennium Falcon');
        });

        it('writes a leader\'s deploy as one deploy block, not as an ability', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: { leader: 'luke-skywalker#faithful-friend', resources: 6 }
            });
            const { context } = contextRef;
            writer = blockWriterOf(contextRef);

            context.player1.clickCard(context.lukeSkywalker);
            context.player1.clickPrompt('Deploy Luke Skywalker');

            expect(context.lukeSkywalker).toBeInZone('groundArena');
            expect(only('deploy')).toEqual(jasmine.objectContaining({ p: 1, src: idOf(context.lukeSkywalker) }));
            expect(blocks('ability').length).toBe(0);
        });

        it('writes a card played with Smuggle, and the card that takes its place in the resource row', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    resources: ['privateer-crew', 'battlefield-marine', 'echo-base-defender', 'tech#source-of-insight', 'daring-raid', 'krayt-dragon', 'atst', 'covert-strength', 'commission', 'hunting-nexu']
                }
            });
            const { context } = contextRef;
            writer = blockWriterOf(contextRef);

            context.player1.clickCard(context.privateerCrew);

            const play = only('play');
            expect(play).toEqual(jasmine.objectContaining({ p: 1, src: idOf(context.privateerCrew), how: 'smuggle' }));
            expect(only('resource')).toEqual(jasmine.objectContaining({ p: 1, amount: 1, parent: play.id }));
        });

        it('re-reads the outer attacker when an attack made inside its attack ends with it', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    groundArena: ['fleet-lieutenant'],
                    leader: { card: 'leia-organa#alliance-general', deployed: true }
                },
                player2: { groundArena: ['sundari-peacekeeper'] }
            });
            const { context } = contextRef;
            writer = blockWriterOf(contextRef);
            writer.checkProjections = true;
            const leia = idOf(context.leiaOrgana);
            const lieutenant = idOf(context.fleetLieutenant);

            // Leia has Raid 1 while she attacks; her On Attack lets the Lieutenant attack before her attack ends
            context.player1.clickCard(context.leiaOrgana);
            context.player1.clickCard(context.sundariPeacekeeper);
            context.player1.clickCard(context.fleetLieutenant);
            context.player1.clickCard(context.p2Base);

            const attacks = blocks('attack');
            expect(attacks.map((attack) => attack.src)).toEqual([leia, lieutenant]);
            expect(attacks[1].via).toBe(leia);
            expect(attacks[1].parent).toBe(only('trigger').id);
            expect(only('trigger').parent).toBe(attacks[0].id);
            expect(powerOf(context.leiaOrgana)).toBe(context.leiaOrgana.getPower());
        });

        it('writes a replaced attacker as a second attack, a child of the first, and re-reads the new attacker', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    leader: { card: 'ig88#ruthless-bounty-hunter', deployed: true },
                    base: 'kestro-city',
                    hand: ['asajj-ventress#death-from-above'],
                    groundArena: ['battlefield-marine']
                }
            });
            const { context } = contextRef;
            writer = blockWriterOf(contextRef);
            writer.checkProjections = true;
            const marine = idOf(context.battlefieldMarine);

            context.player1.clickCard(context.battlefieldMarine);
            context.player1.clickCard(context.p2Base);
            context.player1.clickPrompt('Trigger');

            const asajj = idOf(context.asajjVentress);
            const attacks = blocks('attack');
            expect(attacks.map((attack) => attack.src)).toEqual([marine, asajj]);
            expect(attacks[1].parent).toBe(attacks[0].id);
            // the Marine went back to its owner's hand; Asajj attacks with IG-88's Raid 1
            expect(context.battlefieldMarine).toBeInZone('hand');
            expect(powerOf(context.asajjVentress)).toBe(context.asajjVentress.getPower());
        });

        it('writes the end of the game with the winner and how it ended', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: { groundArena: ['wampa'] },
                player2: { base: { card: 'echo-base', damage: 27 } }
            });
            const { context } = contextRef;
            writer = blockWriterOf(contextRef);
            // the game ends on the "has won" prompt
            context.ignoreUnresolvedActionPhasePrompts = true;

            context.player1.clickCard(context.wampa);
            context.player1.clickCard(context.p2Base);

            expect(only('gameEnd')).toEqual(jasmine.objectContaining({ p: 1, how: 'base' }));
            expect(writer.records[writer.records.length - 1].t).toBe('step');
        });

        it('counts cards put under a deck after the look that showed them ended, without naming them', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hand: ['dont-get-cocky'],
                    deck: ['alliance-dispatcher', 'medal-ceremony', 'wilderness-fighter', 'consortium-starviper']
                },
                player2: { groundArena: ['atat-suppressor'] }
            });
            const { context } = contextRef;
            writer = blockWriterOf(contextRef);

            context.player1.clickCard(context.dontGetCocky);
            context.player1.clickCard(context.atatSuppressor);
            // the revealed card is an entity for the step of this prompt only
            context.player1.clickDone();
            context.player1.clickPrompt('Stop revealing cards');

            const deck = only('deck');
            expect(deck).toEqual(jasmine.objectContaining({ p: 1, src: idOf(context.dontGetCocky), amount: 1, how: 'bottom', parent: only('play').id }));
            expect(deck.targets).toBeUndefined();
        });

        it('names a token on a unit that leaves play before the remove that ends it', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: { hand: ['waylay'] },
                player2: { groundArena: [{ card: 'wampa', upgrades: ['shield'] }] }
            });
            const { context } = contextRef;
            writer = blockWriterOf(contextRef);
            const shield = idOf(context.shield);

            context.player1.clickCard(context.waylay);
            context.player1.clickCard(context.wampa);

            const defeat = only('defeat');
            expect(defeat.targets).toEqual([shield]);
            const removed = writer.records.findIndex((record) => record.t === 'remove' && record.e === shield);
            expect(removed).toBeGreaterThan(-1);
            expect(writer.records.indexOf(defeat)).toBeLessThan(removed);
            expect(only('return')).toEqual(jasmine.objectContaining({ p: 2, targets: [idOf(context.wampa)], amount: 1 }));
        });

        it('writes what a card does after it left the board without naming it, under the block that last did', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    groundArena: ['yoda#trickster-in-exile'],
                    base: { card: 'echo-base', damage: 5 },
                    deck: ['wampa', 'battlefield-marine']
                },
                player2: { hand: ['vanquish'] }
            });
            const { context } = contextRef;
            writer = blockWriterOf(contextRef);
            const yoda = idOf(context.yodaTricksterInExile);

            context.player1.passAction();
            context.player2.clickCard(context.vanquish);
            context.player2.clickCard(context.yodaTricksterInExile);
            context.player1.clickPrompt('Trigger');
            // Yoda is in his deck, and no entity, when the base is chosen
            context.player1.clickCard(context.p1Base);

            const trigger = only('trigger');
            expect(trigger).toEqual(jasmine.objectContaining({ p: 1, src: yoda, text: 'When Defeated' }));
            expect(only('deck')).toEqual(jasmine.objectContaining({ p: 1, targets: [yoda], amount: 1, how: 'top', parent: trigger.id }));
            const heal = only('heal');
            expect(heal).toEqual(jasmine.objectContaining({ p: 1, targets: [idOf(context.p1Base)], amount: 2, parent: trigger.id }));
            expect(heal.src).toBeUndefined();
        });

        it('names the resources an ability readies', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: { hand: ['leia-organa#defiant-princess'] },
                player2: { resources: { readyCount: 5, exhaustedCount: 1 } }
            });
            const { context } = contextRef;
            writer = blockWriterOf(contextRef);
            const exhausted = context.player2.resources.filter((resource: Card) => Reflect.get(resource, 'exhausted') === true);
            expect(exhausted.length).toBe(1);

            context.player1.clickCard(context.leiaOrgana);
            context.player1.clickPrompt('Ready an enemy resource');

            expect(only('ready')).toEqual(jasmine.objectContaining({ p: 1, src: idOf(context.leiaOrgana), targets: [idOf(exhausted[0])], parent: only('trigger').id }));
        });

        it('says that a discard was picked at random', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: { hand: ['lothal-insurgent', 'battlefield-marine'] },
                player2: { hand: ['wampa', 'atst'], deck: ['cartel-spacer'] }
            });
            const { context } = contextRef;
            writer = blockWriterOf(contextRef);

            context.player1.clickCard(context.battlefieldMarine);
            context.player2.passAction();
            context.player1.clickCard(context.lothalInsurgent);

            const random = only('discard');
            expect(random).toEqual(jasmine.objectContaining({ p: 2, src: idOf(context.lothalInsurgent), amount: 1, how: 'random' }));
            expect(random.targets?.length).toBe(1);
        });

        it('writes a discard from an empty hand with amount 0 and no card', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: { groundArena: ['k2so#cassians-counterpart'] },
                player2: { groundArena: ['krayt-dragon'] }
            });
            const { context } = contextRef;
            writer = blockWriterOf(contextRef);

            // K-2SO is defeated attacking, and its controller has the opponent discard from a hand with no card
            context.player1.clickCard(context.k2so);
            context.player1.clickCard(context.kraytDragon);
            context.player1.clickPrompt('The opponent discards a card');

            const trigger = only('trigger');
            const discard = only('discard');
            expect(discard).toEqual(jasmine.objectContaining({ p: 2, src: idOf(context.k2so), amount: 0, parent: trigger.id }));
            expect(discard.targets).toBeUndefined();
            // the option was chosen before the trigger was announced, inside the attack: it is the trigger's child, after it
            const choice = only('choice');
            expect(choice).toEqual(jasmine.objectContaining({ p: 1, parent: trigger.id, text: 'The opponent discards a card' }));
            expect(choice.id).toBeGreaterThan(trigger.id);
        });

        it('writes a delayed effect that the regroup phase sets off after the regroup block, as its child', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    groundArena: ['zorii-bliss#valiant-smuggler'],
                    hand: [],
                    deck: ['battlefield-marine', 'wampa', 'pyke-sentinel']
                },
                player2: { hand: ['vanquish'] }
            });
            const { context } = contextRef;
            writer = blockWriterOf(contextRef);
            context.ignoreUnresolvedActionPhasePrompts = true;

            // Zorii draws on attack and has a card discarded at the start of the regroup phase, from a hand left empty
            context.player1.clickCard(context.zoriiBliss);
            context.player1.clickCard(context.p2Base);
            context.player2.clickCard(context.vanquish);
            context.player2.clickCard(context.zoriiBliss);
            context.player1.clickCard(context.battlefieldMarine);
            context.moveToRegroupPhase();

            const regroup = only('regroup');
            const discard = only('discard');
            const trigger = blocks('trigger').find((block) => block.id === discard.parent);
            expect(trigger).toEqual(jasmine.objectContaining({ p: 1, src: idOf(context.zoriiBliss), parent: regroup.id }));
            expect(discard).toEqual(jasmine.objectContaining({ amount: 0 }));
        });

        it('holds a cost paid over several decisions until its play block', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    leader: 'hera-syndulla#spectre-two',
                    hand: ['the-marauder#a-new-home'],
                    groundArena: ['super-battle-droid', 'r2d2#artooooooooo'],
                    spaceArena: [{ card: 'vuutun-palaa#droid-control-ship', damage: 6 }],
                    resources: 3
                }
            });
            const { context } = contextRef;
            writer = blockWriterOf(contextRef);

            // The Marauder's damage is paid first, then Vuutun Palaa's exhaust, then the play
            context.player1.clickCard(context.theMarauder);
            context.player1.clickCard(context.superBattleDroid);
            context.player1.clickCard(context.r2d2);
            context.player1.clickPrompt('Done');
            context.player1.clickCard(context.superBattleDroid);
            context.player1.clickCard(context.r2d2);
            context.player1.clickPrompt('Done');

            const play = only('play');
            const damage = blocks('damage').find((block) => block.src === idOf(context.theMarauder));
            expect(damage).toEqual(jasmine.objectContaining({ p: 1, parent: play.id }));
        });

        it('writes what an ability did before the end of the game it caused', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    base: { card: 'dagobah-swamp', damage: 28 },
                    hand: ['for-a-cause-i-believe-in'],
                    deck: ['battlefield-marine', 'echo-base-defender', 'specforce-soldier', 'regional-sympathizers']
                },
                player2: { groundArena: ['saw-gerrera#extremist'] }
            });
            const { context } = contextRef;
            writer = blockWriterOf(contextRef);
            context.ignoreUnresolvedActionPhasePrompts = true;

            // Saw Gerrera makes the event cost 2 damage to its player's base, which ends the game
            context.player1.clickCard(context.forACauseIBelieveIn);

            const damage = only('damage');
            const end = only('gameEnd');
            expect(damage.id).toBeLessThan(end.id);
        });

        it('writes the choice of whose triggers resolve first, and groups a seat\'s triggers that waited together', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: { groundArena: ['sabine-wren#explosives-artist'] },
                player2: { groundArena: [{ card: 'chewbacca#loyal-companion', exhausted: true }] },
                autoSingleTarget: true
            });
            const { context } = contextRef;
            writer = blockWriterOf(contextRef);

            context.player1.clickCard(context.sabineWren);
            context.player1.clickPrompt('You');
            context.player1.clickCard(context.p2Base);

            const order = blocks('choice').find((choice) => choice.targets?.[0] === 'p1');
            expect(order).toEqual(jasmine.objectContaining({ p: 1, targets: ['p1'] }));
            // each seat had one trigger waiting: no group
            expect(blocks('trigger').map((trigger) => trigger.group)).toEqual([undefined, undefined]);
        });

        it('gives the triggers of one seat that waited together one group, in the order they resolve', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hand: ['guerilla-soldier'],
                    groundArena: ['allegiant-general-pryde#ruthless-and-loyal']
                },
                player2: {
                    groundArena: [
                        { card: 'wampa', upgrades: ['shield'] },
                        { card: 'battlefield-marine', upgrades: ['devotion'] }
                    ]
                }
            });
            const { context } = contextRef;
            writer = blockWriterOf(contextRef);
            const pryde = idOf(context.allegiantGeneralPryde);
            const chosen = [[idOf(context.shield)], [idOf(context.devotion)]];

            context.player1.clickCard(context.guerillaSoldier);
            context.player1.clickPrompt('Deal indirect damage to opponent');
            context.player2.setDistributeIndirectDamagePromptState(new Map([
                [context.wampa, 2],
                [context.battlefieldMarine, 1]
            ]));
            // Pryde's ability triggered once for each damaged unit
            context.player1.clickPrompt('Resolve next');
            context.player1.clickCard(context.shield);
            context.player1.clickCard(context.devotion);

            const waited = blocks('trigger').filter((trigger) => trigger.src === pryde);
            expect(waited.length).toBe(2);
            expect(waited[0].group).toBeDefined();
            expect(waited[1].group).toBe(waited[0].group);
            expect(waited.map((trigger) => trigger.targets)).toEqual(chosen);
        });

        it('writes who was chosen to start with the initiative', async function () {
            await contextRef.setupTestAsync({ phase: 'setup' });
            const { context } = contextRef;
            writer = blockWriterOf(contextRef);

            context.selectInitiativePlayer(context.player2);

            const choices = blocks('choice');
            expect(choices.length).toBe(1);
            expect(choices[0].targets).toEqual(['p2']);
            const game: Record<string, unknown> = writer.currentBoard().entities.g.a;
            expect(game.initiative).toBe(2);
        });

        it('holds a cost paid for a card until its play block, and writes it as the play\'s child', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hand: ['count-dooku#fallen-jedi'],
                    groundArena: ['battle-droid', 'battlefield-marine']
                },
                player2: { groundArena: ['wampa'] }
            });
            const { context } = contextRef;
            writer = blockWriterOf(contextRef);
            // the game stops on the target of Count Dooku's When Played
            context.ignoreUnresolvedActionPhasePrompts = true;
            const droid = idOf(context.battleDroid);

            context.player1.clickCard(context.countDooku);
            context.player1.clickPrompt('Trigger Exploit');
            context.player1.clickCard(context.battleDroid);
            context.player1.clickPrompt('Done');

            const play = only('play');
            const cost = blocks('defeat').find((defeat) => defeat.how === 'cost');
            expect(cost).toEqual(jasmine.objectContaining({ p: 1, targets: [droid], parent: play.id }));
        });

        it('writes the option chosen from an ability\'s menu, as a child of the ability it was chosen for', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    deck: ['takedown', 'vanquish'],
                    groundArena: ['battlefield-marine'],
                    leader: 'grand-admiral-thrawn#patient-and-insightful',
                    resources: 3
                },
                player2: { groundArena: ['wampa'], deck: ['specforce-soldier'] },
                phaseTransitionHandler: (phase) => {
                    if (phase === 'action') {
                        contextRef.context.player1.clickDone();
                    }
                }
            });
            const { context } = contextRef;
            writer = blockWriterOf(contextRef);

            context.player1.clickCard(context.grandAdmiralThrawn);
            // chosen while the ability's targets are, before the ability is announced
            context.player1.clickPrompt('Reveal the top card of your deck');
            context.player1.clickCard(context.wampa);

            const ability = only('ability');
            const choice = only('choice');
            expect(choice).toEqual(jasmine.objectContaining({ p: 1, src: idOf(context.grandAdmiralThrawn), text: 'Reveal the top card of your deck', parent: ability.id }));
            expect(choice.id).toBeGreaterThan(ability.id);
        });
    });

    undoIntegration(function(contextRef) {
        it('writes the same blocks when an action is undone and taken again', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: { hand: ['patrolling-vwing'], groundArena: ['wampa'] },
                player2: { groundArena: ['battlefield-marine'] }
            });
            const { context } = contextRef;
            const writer = blockWriterOf(contextRef);
            const act = () => {
                context.player1.clickCard(context.patrollingVwing);
                expect(context.player2).toBeActivePlayer();
            };

            act();
            const firstRun = [...writer.records];
            expect(blocksOf(firstRun).map((block) => block.kind)).toEqual(['play', 'trigger', 'draw']);

            expect(contextRef.snapshot.rollbackToSnapshot({ type: 'action', playerId: context.player1.id })).toBeTrue();
            act();

            expect(writer.records).toEqual(firstRun);
            expect(writer.undos).toBe(1);
            expectSound(writer);
        });

        it('keeps the trigger that the engine sets off again while it restores a rollback point', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: { hand: ['sneak-attack', 'ruthless-raider'] },
                player2: { groundArena: ['wampa'] }
            });
            const { context } = contextRef;
            const writer = blockWriterOf(contextRef);

            context.player1.clickCard(context.sneakAttack);
            context.player1.clickCard(context.ruthlessRaider);
            context.player1.clickCard(context.wampa);
            // Sneak Attack defeats the Raider as the regroup phase starts, and its When Defeated asks for a unit
            context.moveToRegroupPhase();
            context.player1.clickCard(context.wampa);
            const firstRun = [...writer.records];

            // the engine runs the start of the phase again before the writer hears of the rollback
            expect(contextRef.snapshot.rollbackToSnapshot({ type: 'quick', playerId: context.player1.id })).toBeTrue();
            context.player1.clickCard(context.wampa);

            expect(writer.records).toEqual(firstRun);
            const raider = writer.boardProjector.entityIdOf(context.ruthlessRaider);
            const triggers = blocksOf(writer.records, 'trigger').filter((trigger) => trigger.src === raider);
            // one ability with two timings, named each time for the one that fired
            expect(triggers.map((trigger) => trigger.text)).toEqual(['When Played', 'When Defeated']);
            expect(blocksOf(writer.records, 'damage').filter((block) => block.parent === triggers[1].id).length).toBe(1);
            // both passes that ended the action phase came before the restored point, and are still written
            expect(blocksOf(writer.records, 'pass').map((pass) => pass.p)).toEqual([2, 1]);
            expectSound(writer);
        });
    });
});

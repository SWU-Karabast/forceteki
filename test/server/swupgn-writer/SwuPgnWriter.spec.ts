import type { Board, CreateRecord, Entity, SwuRecord } from '@swupgn/format';
import { apply } from '@swupgn/format';
import type { Card } from '../../../server/game/core/card/Card';
import { cardIdOf } from '../../../server/game/core/swupgn/SwuPgnCardIds';
import { AudienceTracker } from '../../../server/game/core/swupgn/AudienceTracker';
import { SwuPgnWriter } from '../../../server/game/core/swupgn/SwuPgnWriter';

describe('SwuPgnWriter', function() {
    integration(function(contextRef) {
        function writerOf(): SwuPgnWriter {
            const writer = contextRef.context.game.swuPgnWriter;
            expect(writer).withContext('the game has a writer')
                .not.toBeNull();
            return writer;
        }

        function steps(records: readonly SwuRecord[]): number[] {
            return records.filter((record) => record.t === 'step').map((record) => (record.t === 'step' ? record.seq : -1));
        }

        /** The records after the step with this seq, up to and including the next step. */
        function groupAfter(records: readonly SwuRecord[], seq: number): SwuRecord[] {
            const start = records.findIndex((record) => record.t === 'step' && record.seq === seq);
            expect(start).withContext(`step ${seq}`)
                .toBeGreaterThan(-1);
            const rest = records.slice(start + 1);
            const end = rest.findIndex((record) => record.t === 'step');
            return end === -1 ? rest : rest.slice(0, end + 1);
        }

        /** The ids of the entities on the board showing this card. */
        function idsOf(card: Card, board: Board): number[] {
            return Object.entries(board.entities)
                .filter(([, entity]) => entity.card === cardIdOf(card))
                .map(([id]) => Number(id));
        }

        function idOf(card: Card, board: Board = writerOf().currentBoard()): number {
            const ids = idsOf(card, board);
            expect(ids.length).withContext(`entities for ${card.internalName}`)
                .toBe(1);
            return ids[0];
        }

        function entityOf(card: Card, board: Board = writerOf().currentBoard()): Entity {
            return board.entities[String(idOf(card, board))];
        }

        afterEach(function () {
            const writer = contextRef.context.game.swuPgnWriter;
            expect(writer?.errors).withContext('writer errors')
                .toBe(0);
        });

        describe('in the action phase', function () {
            beforeEach(async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        hand: ['battlefield-marine', 'pyke-sentinel'],
                        groundArena: ['wampa', 'atst'],
                        spaceArena: ['cartel-spacer'],
                        deck: ['moisture-farmer', 'cell-block-guard']
                    },
                    player2: {
                        hand: ['vanquish'],
                        groundArena: ['frontier-atrt', 'death-trooper'],
                        spaceArena: ['tieln-fighter']
                    }
                });
            });

            it('starts its baseline after setup: one step 0 and no record after it', function () {
                const records = writerOf().records;

                expect(steps(records)).toEqual([0]);
                expect(records[records.length - 1]).toEqual({ t: 'step', seq: 0 });
            });

            it('writes one step per decision, with a played unit revealed before it moves into play', function () {
                const { context } = contextRef;
                const writer = writerOf();

                context.player1.clickCard(context.battlefieldMarine);

                const records = writer.records;
                expect(steps(records)).toEqual([0, 1]);
                expect(records[records.length - 1]).toEqual({ t: 'step', seq: 1 });

                const marine = idOf(context.battlefieldMarine);
                const group = groupAfter(records, 0);
                const moved = group.findIndex((record) => record.t === 'set' && record.e === marine && record.zone === 'ground');
                const revealed = group.findIndex((record) => record.t === 'reveal' && record.e === marine);
                expect(moved).toBeGreaterThan(-1);
                expect(revealed).toBeGreaterThan(-1);
                expect(revealed).toBeLessThan(moved);
            });

            it('writes records that apply to the board it holds', function () {
                const { context } = contextRef;
                const writer = writerOf();

                context.player1.clickCard(context.battlefieldMarine);
                context.player2.clickCard(context.vanquish);
                context.player2.clickCard(context.wampa);
                context.player1.clickCard(context.atst);
                context.player1.clickCard(context.frontierAtrt);

                // a step after each decision: play, play the event, choose its target, attack, choose the defender
                expect(steps(writer.records)).toEqual([0, 1, 2, 3, 4, 5]);
                expect(context.wampa).toBeInZone('discard');
                expect(context.player2).toBeActivePlayer();
                expect(apply([...writer.records])).toEqual(writer.currentBoard());
            });

            it('writes no step for a click that opens no prompt and changes nothing', function () {
                const { context } = contextRef;
                const writer = writerOf();
                const before = [...writer.records];

                context.player1.clickCardNonChecking(context.frontierAtrt);

                expect(writer.records).toEqual(before);
            });

            it('makes a card that enters a deck and comes back a new entity (W-22)', function () {
                const { context } = contextRef;
                const writer = writerOf();
                const inHand = idOf(context.pykeSentinel);

                context.player1.moveCard(context.pykeSentinel, 'deck');
                expect(idsOf(context.pykeSentinel, writer.currentBoard())).toEqual([]);
                expect(writer.records).toContain({ t: 'remove', e: inHand });

                context.player1.moveCard(context.pykeSentinel, 'hand');
                const drawn = idOf(context.pykeSentinel);
                expect(drawn).not.toBe(inHand);
                expect(entityOf(context.pykeSentinel).to).toEqual([1]);
            });

            it('keeps a card known to all once it was in a public zone, even when it leaves it before the next flush', function () {
                const { context } = contextRef;
                const writer = writerOf();

                // both moves inside one flush interval, with no decision point between them
                context.pykeSentinel.moveTo('discard');
                context.pykeSentinel.moveTo('hand');
                context.game.continue();

                expect(context.pykeSentinel).toBeInZone('hand');
                expect(entityOf(context.pykeSentinel).to).toBe('all');
                expect(apply([...writer.records])).toEqual(writer.currentBoard());
            });
        });

        it('writes a card drawn and discarded between two decisions: a create in hand, then a set to discard (W-37)', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                autoSingleTarget: true,
                player1: {
                    hand: ['mos-espa-watermonger'],
                    deck: ['atst']
                }
            });
            const { context } = contextRef;
            const writer = writerOf();
            // the default 'decision' mode may leave out a card that comes and goes inside one step group (W-37)
            writer.projectsAtFlushPoints = true;

            context.player1.clickCard(context.mosEspaWatermonger);
            const seqsBeforeDraw = steps(writer.records);
            const seqBeforeDraw = seqsBeforeDraw[seqsBeforeDraw.length - 1];
            context.player1.clickPrompt('Trigger');
            expect(context.atst).toBeInZone('discard');

            const atst = idOf(context.atst);
            const group = groupAfter(writer.records, seqBeforeDraw);
            const created = group.findIndex((record) => record.t === 'create' && record.e === atst);
            const discarded = group.findIndex((record) => record.t === 'set' && record.e === atst && record.zone === 'discard');
            expect(created).toBeGreaterThan(-1);
            expect(group[created]).toEqual(jasmine.objectContaining({ zone: 'hand', owner: 1, to: [1] }));
            expect(discarded).toBeGreaterThan(created);
        });

        it('writes a token created and defeated in one action: a create, then a remove (W-37)', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hasForceToken: true,
                    hand: ['darth-tyranus#servant-of-sidious']
                },
                player2: {
                    groundArena: ['wampa']
                }
            });
            const { context } = contextRef;
            const writer = writerOf();
            const start = writer.records.length;

            // Shielded gives him a Shield token, then Ambush attacks Wampa, and Wampa's 4 damage defeats the token
            context.player1.clickCard(context.darthTyranus);
            context.player1.clickPrompt('Shielded');
            context.player1.clickPrompt('Trigger');
            context.player1.clickCard(context.wampa);

            expect(context.darthTyranus).toHaveExactUpgradeNames([]);
            expect(context.darthTyranus.damage).toBe(0);
            expect(context.player2).toBeActivePlayer();

            const action = writer.records.slice(start);
            const created = action.find((record): record is CreateRecord => record.t === 'create' && record.card?.startsWith('TOKEN:shield'));
            expect(created).withContext('the shield token create')
                .toBeDefined();
            const removed = action.findIndex((record) => record.t === 'remove' && record.e === created?.e);
            expect(removed).toBeGreaterThan(action.indexOf(created));
        });

        it('writes a unit that enters play and gets a token in one window: the unit\'s move before the token\'s create (W-28)', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hand: ['zealous-soldier']
                }
            });
            const { context } = contextRef;
            const writer = writerOf();
            const start = writer.records.length;

            context.player1.clickCard(context.zealousSoldier);
            expect(context.zealousSoldier).toHaveExactUpgradeNames(['advantage']);

            const soldier = idOf(context.zealousSoldier);
            const action = writer.records.slice(start);
            const moved = action.findIndex((record) => record.t === 'set' && record.e === soldier && record.zone === 'ground');
            const created = action.findIndex((record) => record.t === 'create' && record.parent === soldier);
            expect(moved).toBeGreaterThan(-1);
            expect(created).toBeGreaterThan(moved);
            expect(apply([...writer.records])).toEqual(writer.currentBoard());
        });

        it('writes a unit that changes arena with an upgrade: the upgrade is detached, the unit moves, the upgrade is attached again (W-28)', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hand: ['low-altitude-combat'],
                    spaceArena: [{ card: 'awing', exhausted: true, upgrades: ['mastery'] }],
                    groundArena: ['8d8#daimyos-majordomo']
                }
            });
            const { context } = contextRef;
            const writer = writerOf();
            const awing = idOf(context.awing);
            const mastery = idOf(context.mastery);
            const start = writer.records.length;

            context.player1.clickCard(context.lowAltitudeCombat);
            context.player1.clickCard(context.awing);
            expect(context.awing).toBeInZone('groundArena');

            const action = writer.records.slice(start);
            const detached = action.findIndex((record) => record.t === 'set' && record.e === mastery && record.parent === null);
            const moved = action.findIndex((record) => record.t === 'set' && record.e === awing && record.zone === 'ground');
            const attached = action.findIndex((record) => record.t === 'set' && record.e === mastery && record.parent === awing && record.zone === 'ground');
            expect(detached).toBeGreaterThan(-1);
            expect(moved).toBeGreaterThan(detached);
            expect(attached).toBeGreaterThan(moved);
            expect(entityOf(context.mastery)).toEqual(jasmine.objectContaining({ zone: 'ground', parent: awing, rel: 'attached' }));

            context.player1.clickPrompt('Pass');
            expect(apply([...writer.records])).toEqual(writer.currentBoard());
        });

        describe('a deck search', function () {
            beforeEach(async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        hand: ['mon-mothma#voice-of-the-rebellion'],
                        deck: ['cell-block-guard', 'pyke-sentinel', 'volunteer-soldier', 'cartel-spacer', 'battlefield-marine', 'wampa', 'viper-probe-droid']
                    }
                });
            });

            it('shows the viewed deck cards at the step of its prompt, then moves the chosen one to hand as the same entity and removes the others', function () {
                const { context } = contextRef;
                const writer = writerOf();
                const unchosen = [context.cellBlockGuard, context.pykeSentinel, context.volunteerSoldier, context.cartelSpacer];

                context.player1.clickCard(context.monMothma);

                // the search prompt is open, and the step just written shows the top 5 as deck entities only the searcher knows
                const promptSeq = writer.currentBoard().seq;
                expect(writer.records[writer.records.length - 1]).toEqual({ t: 'step', seq: promptSeq });
                const searching = writer.currentBoard();
                for (const card of [...unchosen, context.battlefieldMarine]) {
                    expect(entityOf(card, searching)).withContext(card.internalName)
                        .toEqual(jasmine.objectContaining({ zone: 'deck', owner: 1, to: [1] }));
                }
                expect(idsOf(context.wampa, searching)).toEqual([]);
                const marine = idOf(context.battlefieldMarine, searching);
                const unchosenIds = unchosen.map((card) => idOf(card, searching));

                context.player1.clickCardInDisplayCardPrompt(context.battlefieldMarine);
                context.player2.clickDone();
                expect(context.battlefieldMarine).toBeInZone('hand');

                const after = writer.currentBoard();
                expect(idOf(context.battlefieldMarine, after)).toBe(marine);
                const group = groupAfter(writer.records, promptSeq);
                expect(group).toContain(jasmine.objectContaining({ t: 'set', e: marine, zone: 'hand' }));
                for (const id of unchosenIds) {
                    expect(group).toContain({ t: 'remove', e: id });
                }
                for (const card of unchosen) {
                    expect(idsOf(card, after)).withContext(card.internalName)
                        .toEqual([]);
                }
                expect(apply([...writer.records])).toEqual(after);
            });
        });

        it('shows the cards of a top-or-bottom look at the step of its prompt and removes them in the next step group', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hand: ['inferno-four#unforgetting'],
                    deck: ['foundling', 'pyke-sentinel', 'atst', 'cartel-spacer', 'wampa']
                }
            });
            const { context } = contextRef;
            const writer = writerOf();

            context.player1.clickCard(context.infernoFour);
            expect(context.player1).toHaveExactSelectableDisplayPromptCards([context.foundling, context.pykeSentinel]);

            const promptSeq = writer.currentBoard().seq;
            expect(writer.records[writer.records.length - 1]).toEqual({ t: 'step', seq: promptSeq });
            const looking = writer.currentBoard();
            const viewed = [context.foundling, context.pykeSentinel].map((card) => {
                expect(entityOf(card, looking)).withContext(card.internalName)
                    .toEqual(jasmine.objectContaining({ zone: 'deck', to: [1] }));
                return idOf(card, looking);
            });
            expect(idsOf(context.atst, looking)).toEqual([]);

            context.player1.clickDisplayCardPromptButton(context.foundling.uuid, 'bottom');
            context.player1.clickDisplayCardPromptButton(context.pykeSentinel.uuid, 'top');
            expect(context.player2).toBeActivePlayer();

            const group = groupAfter(writer.records, promptSeq);
            for (const id of viewed) {
                expect(group).toContain({ t: 'remove', e: id });
            }
            expect(apply([...writer.records])).toEqual(writer.currentBoard());
        });

        it('makes a mulligan a new hand of new entities, with a step at each setup decision (W-22, W-39)', async function () {
            await contextRef.setupTestAsync({
                phase: 'setup',
                player1: {
                    deck: ['armed-to-the-teeth', 'collections-starhopper', 'covert-strength', 'chewbacca#pykesbane', 'battlefield-marine', 'battlefield-marine',
                        'battlefield-marine', 'moment-of-peace', 'moment-of-peace', 'moment-of-peace', 'moment-of-peace']
                },
                player2: {
                    deck: ['moisture-farmer', 'atst', 'atst', 'atst', 'atst', 'atst', 'atst', 'atst', 'wampa', 'atst', 'atst']
                }
            });
            const { context } = contextRef;
            const writer = writerOf();
            const gameAt = (seq: number): Entity['a'] => {
                const at = writer.records.findIndex((record) => record.t === 'step' && record.seq === seq);
                const board: Board = apply([...writer.records.slice(0, at + 1)]);
                const game: Entity = board.entities.g;
                return game.a;
            };
            const phaseAt = (seq: number): unknown => gameAt(seq)?.phase;
            const roundAt = (seq: number): unknown => gameAt(seq)?.round;

            // step 0: who takes the initiative, before the opening hands
            expect(steps(writer.records)).toEqual([0]);
            expect(phaseAt(0)).toBe('setup');
            expect(roundAt(0)).withContext('round 0 during setup')
                .toBe(0);

            context.selectInitiativePlayer(context.player1);
            const handIds = (board: Board) => Object.entries(board.entities)
                .filter(([, entity]) => entity.zone === 'hand' && entity.owner === 1)
                .map(([id]) => Number(id));
            const firstHand = handIds(writer.currentBoard());
            expect(firstHand.length).toBe(6);
            // step 1: the mulligans, one step for both seats
            expect(steps(writer.records)).toEqual([0, 1]);

            context.player1.clickPrompt('Mulligan');
            expect(steps(writer.records)).withContext('one seat answering the mulligan prompt writes no step')
                .toEqual([0, 1]);
            context.player2.clickPrompt('Keep');

            const secondHand = handIds(writer.currentBoard());
            expect(secondHand.length).toBe(6);
            expect(secondHand.filter((id) => firstHand.includes(id))).toEqual([]);
            // the first hand goes back into the deck in the mulligan's step group
            const mulliganGroup = groupAfter(writer.records, 1);
            for (const id of firstHand) {
                expect(mulliganGroup).toContain({ t: 'remove', e: id });
            }
            // step 2: the opening resources, one step for both seats
            expect(steps(writer.records)).toEqual([0, 1, 2]);
            expect(phaseAt(2)).toBe('setup');

            context.player1.clickAnyOfSelectableCards(2);
            context.player1.clickDone();
            expect(steps(writer.records)).withContext('one seat answering the resource prompt writes no step')
                .toEqual([0, 1, 2]);
            context.player2.clickAnyOfSelectableCards(2);
            context.player2.clickDone();

            expect(context.game.currentPhase).toBe('action');
            expect(steps(writer.records)).toEqual([0, 1, 2, 3]);
            expect(phaseAt(3)).toBe('action');
            expect(writer.records[writer.records.length - 1]).toEqual({ t: 'step', seq: 3 });
            expect(apply([...writer.records])).toEqual(writer.currentBoard());
        });
    });

    undoIntegration(function(contextRef) {
        it('writes the same records when a search is undone and redone with the same choice', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    hand: ['mon-mothma#voice-of-the-rebellion'],
                    deck: ['cell-block-guard', 'pyke-sentinel', 'volunteer-soldier', 'cartel-spacer', 'battlefield-marine', 'wampa', 'viper-probe-droid']
                }
            });
            const { context } = contextRef;
            const writer = context.game.swuPgnWriter;
            const search = () => {
                context.player1.clickCard(context.monMothma);
                context.player1.clickCardInDisplayCardPrompt(context.battlefieldMarine);
                context.player2.clickDone();
                expect(context.battlefieldMarine).toBeInZone('hand');
            };

            search();
            const firstRun = [...writer.records];

            expect(contextRef.snapshot.rollbackToSnapshot({ type: 'action', playerId: context.player1.id })).toBeTrue();
            expect(context.monMothma).toBeInZone('hand');
            search();

            expect(writer.records).toEqual(firstRun);
            expect(writer.undos).toBe(1);
            expect(writer.errors).toBe(0);
        });
    });
});

describe('SwuPgnWriter that cannot be built', function() {
    let failuresBefore = 0;

    // before the harness's own beforeEach, which builds the game
    beforeEach(function () {
        failuresBefore = SwuPgnWriter.constructionFailures;
        spyOn(AudienceTracker.prototype, 'register').and.throwError('writer construction failed');
    });

    integration(function(contextRef) {
        it('leaves the game running with no writer, and counts the failure', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: { hand: ['battlefield-marine'] }
            });
            const { context } = contextRef;

            expect(context.game.swuPgnWriter).toBeNull();
            expect(SwuPgnWriter.constructionFailures).toBe(failuresBefore + 1);

            context.player1.clickCard(context.battlefieldMarine);
            expect(context.battlefieldMarine).toBeInZone('groundArena');
        });
    });
});

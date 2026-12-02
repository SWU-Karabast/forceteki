import { apply } from '@swupgn/format';
import type { SwuRecord } from '@swupgn/format';
import type { SwuPgnRoundTripSubject } from '../../helpers/SwuPgnRoundTrip';
import { RevealLog, StepRecorder, checkSwuPgnRoundTrip, checkSwuPgnSubject, swuPgnSubjectOf } from '../../helpers/SwuPgnRoundTrip';

describe('SWU-PGN round-trip checker', function() {
    integration(function(contextRef) {
        let log: RevealLog;
        let recorder: StepRecorder;

        /** The subject of a short game: p1 plays a unit; p2 holds a card in hand and its resources. */
        async function subjectOfAGameAsync(): Promise<SwuPgnRoundTripSubject> {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: { hand: ['battlefield-marine'] },
                player2: { hand: ['wampa'] },
            });
            const { context } = contextRef;
            log = new RevealLog();
            log.install(context.game);
            recorder = new StepRecorder();
            recorder.install(context.game);
            // start the records again so the recorder sees step 0 too
            context.game.swuPgnWriter.restartBaseline();
            log.reset();

            context.player1.clickCard(context.battlefieldMarine);
            return swuPgnSubjectOf(context.game, log, recorder);
        }

        /** The subject with its records replaced, and the writer's board the one they give, so only `check` sees them. */
        function withRecords(subject: SwuPgnRoundTripSubject, records: SwuRecord[]): SwuPgnRoundTripSubject {
            return { ...subject, records, currentBoard: apply(records) };
        }

        it('finds nothing wrong with the files of a game', async function () {
            const subject = await subjectOfAGameAsync();

            expect(subject.stepCaptures.length).withContext('a capture at every step')
                .toBe(subject.records.filter((record) => record.t === 'step').length);
            expect(checkSwuPgnSubject(subject)).toEqual([]);
            expect(checkSwuPgnRoundTrip(contextRef.context.game, log, recorder)).toEqual([]);
        });

        it('finds a step whose records do not replay to the writer\'s board at that step', async function () {
            const subject = await subjectOfAGameAsync();
            const captures = subject.stepCaptures.map((capture) => ({ ...capture }));
            const board = apply(subject.records, { untilSeq: 0 });
            board.entities.g.a.round = 99;
            captures[0] = { ...captures[0], board };

            const problems = checkSwuPgnSubject({ ...subject, stepCaptures: captures });

            expect(problems).toEqual([jasmine.stringMatching(/^step drift: .*step 0: entities g differ/)]);
        });

        it('finds a step that has no captured board', async function () {
            const subject = await subjectOfAGameAsync();

            const problems = checkSwuPgnSubject({ ...subject, stepCaptures: subject.stepCaptures.slice(1) });

            expect(problems).toContain(jasmine.stringMatching(/^step drift: .*no board was captured/));
        });

        it('finds a view that names, at a step, a hidden card the engine had not shown its seat', async function () {
            const subject = await subjectOfAGameAsync();

            // the full file, passed off as seat 1's: it names p2's hand and resources at every step
            const problems = checkSwuPgnSubject({ ...subject, files: { ...subject.files, 1: subject.files.full } });

            expect(problems).toContain(jasmine.stringMatching(/^step leak: fileFor\(1\) names hidden cards .*step 0: .*in p2's (hand|resource)/));
        });

        it('allows a hidden card the engine showed the seat at that step', async function () {
            const subject = await subjectOfAGameAsync();
            const captures = subject.stepCaptures.map((capture) => ({
                ...capture,
                shown: { 1: new Set([...capture.shown[1], ...capture.hidden.map((card) => card.uuid)]), 2: capture.shown[2] }
            }));
            const shownCards = subject.hiddenCards.map((card) => (card.owner === 2 ? { ...card, seenBy: [1] } : card));

            const problems = checkSwuPgnSubject({ ...subject, stepCaptures: captures, hiddenCards: shownCards, files: { ...subject.files, 1: subject.files.full } });

            expect(problems).toEqual([]);
        });

        /** The subject with the engine's own state at the last step changed by `change`, as if the writer had misread it. */
        function withEngine(subject: SwuPgnRoundTripSubject, change: (engine: SwuPgnRoundTripSubject['stepCaptures'][number]['engine']) => void): SwuPgnRoundTripSubject {
            const captures = subject.stepCaptures.map((capture) => ({ ...capture, engine: structuredClone(capture.engine) }));
            change(captures[captures.length - 1].engine);
            return { ...subject, stepCaptures: captures };
        }

        it('compares every view with the engine\'s own zones: a card\'s damage, in every view of a public zone', async function () {
            const subject = await subjectOfAGameAsync();
            expect(subject.stepCaptures.every((capture) => capture.engine !== undefined)).toBeTrue();

            // the Marine p1 played: the engine says it has taken 2 damage, and no view says so
            const problems = checkSwuPgnSubject(withEngine(subject, (engine) => {
                expect(engine.groups['ground|1'].length).toBe(1);
                engine.groups['ground|1'][0].damage = 2;
            }));
            expect(problems.length).toBe(4);
            for (const [i, view] of ['full', '1', '2', 'public'].entries()) {
                expect(problems[i]).toMatch(new RegExp(`^engine: fileFor\\(${view}\\) .*p1's ground, place 0: damage is 0, the engine has 2`));
            }
        });

        it('compares the order of a zone with the engine\'s: two resources the other way round', async function () {
            const subject = await subjectOfAGameAsync();
            const problems = checkSwuPgnSubject(withEngine(subject, (engine) => {
                const row = engine.groups['resource|2'];
                expect(row.length).toBeGreaterThan(1);
                // make the two differ, then swap them
                row[0].exhausted = !row[1].exhausted;
                [row[0], row[1]] = [row[1], row[0]];
            }));
            // every view sees the row and its exhausted cards, the other seat's file included
            expect(problems.length).toBe(4);
            for (const problem of problems) {
                expect(problem).toMatch(/p2's resource, place [01]: /);
            }
        });

        it('finds a view that lacks a card the engine holds where its seat can see: the completeness of a seat\'s own file', async function () {
            const subject = await subjectOfAGameAsync();
            const problems = checkSwuPgnSubject(withEngine(subject, (engine) => {
                engine.groups['hand|2'].push({ card: 'SOR#095' });
            }));
            // p2's own file and the full file must hold the card; p1's file and the public file hold the hand as a count
            expect(problems.length).toBe(2);
            expect(problems[0]).toMatch(/^engine: fileFor\(full\) .*p2's hand has 1 entities, the engine has 2 cards/);
            expect(problems[1]).toMatch(/^engine: fileFor\(2\) .*p2's hand has 1 entities, the engine has 2 cards/);
        });

        it('skips a game with no writer', function () {
            expect(checkSwuPgnRoundTrip({ swuPgnWriter: null }, new RevealLog())).toEqual([]);
        });

        it('finds records that do not replay to the writer\'s board', async function () {
            const subject = await subjectOfAGameAsync();
            const board = apply(subject.records);
            board.entities.g.a.round = 99;

            const problems = checkSwuPgnSubject({ ...subject, currentBoard: board });

            expect(problems.length).toBe(1);
            expect(problems[0]).toMatch(/^round-trip: .*entity g/);
        });

        it('finds a view that does not validate', async function () {
            const subject = await subjectOfAGameAsync();

            const problems = checkSwuPgnSubject({ ...subject, files: { ...subject.files, 2: 'not a file' } });

            expect(problems.length).toBe(1);
            expect(problems[0]).toMatch(/^valid: validate\(fileFor\(2\)\) is malformed/);
        });

        it('finds an attribute that is not in the registry', async function () {
            const subject = await subjectOfAGameAsync();
            const records: SwuRecord[] = [...subject.records, { t: 'set', e: 'g', a: { bogus: 1 } }];

            const problems = checkSwuPgnSubject(withRecords(subject, records));

            expect(problems).toEqual([jasmine.stringMatching(/^registry: 'bogus' is not in the registry \(entity g\)/)]);
        });

        it('finds an attribute on an entity kind it is not registered for', async function () {
            const subject = await subjectOfAGameAsync();
            const records: SwuRecord[] = [...subject.records, { t: 'set', e: 'p1', a: { damage: 1 } }];

            const problems = checkSwuPgnSubject(withRecords(subject, records));

            expect(problems).toEqual([jasmine.stringMatching(/^registry: 'damage' is not allowed on seat \(entity p1; on unit\|base\)/)]);
        });

        it('finds a view that names a hidden card its viewer was not shown', async function () {
            const subject = await subjectOfAGameAsync();

            // the full file, passed off as seat 1's: it names p2's hand and resources (the per-step check, with no
            // captures here, is the case below)
            const problems = checkSwuPgnSubject({ ...subject, stepCaptures: undefined, files: { ...subject.files, 1: subject.files.full } });

            expect(problems.length).toBe(1);
            expect(problems[0]).toMatch(/^leak: fileFor\(1\) names hidden cards .*in p2's (hand|resource)/);
        });

        it('allows a hidden card the reveal log says was shown to the viewer', async function () {
            const subject = await subjectOfAGameAsync();
            const shown = subject.hiddenCards.map((card) => (card.owner === 2 ? { ...card, seenBy: [1] } : card));

            const problems = checkSwuPgnSubject({ ...subject, stepCaptures: undefined, hiddenCards: shown, files: { ...subject.files, 1: subject.files.full } });

            expect(problems).toEqual([]);
        });

        it('finds writer errors', async function () {
            const subject = await subjectOfAGameAsync();

            expect(checkSwuPgnSubject({ ...subject, errors: 2 })).toEqual([jasmine.stringMatching(/^errors: the writer counted 2 error/)]);
        });

        it('logs a card that passes through a public zone as shown to both seats, until it enters a deck', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player2: { hand: ['wampa'] },
            });
            const { context } = contextRef;
            log = new RevealLog();
            log.install(context.game);

            context.player2.moveCard(context.wampa, 'discard');
            context.player2.moveCard(context.wampa, 'hand');
            expect(log.seatsThatSaw(context.wampa.uuid)).toEqual([1, 2]);
            expect(checkSwuPgnRoundTrip(context.game, log)).toEqual([]);

            context.player2.moveCard(context.wampa, 'deck');
            expect(log.seatsThatSaw(context.wampa.uuid)).toEqual([]);
            expect(log.seatsThatSaw(context.wampa.uuid, true)).toEqual([1, 2]);
        });

        it('logs a card in a public zone of the starting board as shown to both seats', async function () {
            await contextRef.setupTestAsync({
                phase: 'action',
                player2: { groundArena: ['wampa'], hand: ['battlefield-marine'] },
            });
            const { context } = contextRef;
            log = new RevealLog();
            log.install(context.game);
            log.reset();

            expect(log.seatsThatSaw(context.wampa.uuid)).toEqual([1, 2]);
            expect(log.seatsThatSaw(context.battlefieldMarine.uuid)).toEqual([]);

            // a unit returned to its owner's hand stays known to the opponent
            context.player2.moveCard(context.wampa, 'hand');
            expect(checkSwuPgnRoundTrip(context.game, log)).toEqual([]);
        });
    });
});

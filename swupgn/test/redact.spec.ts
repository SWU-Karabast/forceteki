import * as fs from 'fs';
import * as path from 'path';
import { parse } from '../src/parse';
import { serialize } from '../src/serialize';
import { apply } from '../src/apply';
import { redact } from '../src/writer/redact';
import type { View } from '../src/writer/redact';
import { validate } from '../src/validate/index';
import { SwuPgnError } from '../src/errors';
import type { CreateRecord, SwuPgnFile, SwuRecord } from '../src/generated/types';

const packageDir = path.resolve(__dirname, '..', '..');
const vectorsDir = path.join(packageDir, 'vectors');
const manifest: { vectors: { name: string; profiles: string[] }[] } = JSON.parse(fs.readFileSync(path.join(vectorsDir, 'manifest.json'), 'utf8'));

const VIEWS: { profile: string; view: View }[] = [{ profile: 'p1', view: 1 }, { profile: 'p2', view: 2 }, { profile: 'public', view: 'public' }];

function read(rel: string): string {
    return fs.readFileSync(path.join(vectorsDir, rel), 'utf8');
}

function codeOf(fn: () => unknown): string | undefined {
    try {
        fn();
    } catch (e) {
        if (e instanceof SwuPgnError) {
            return e.code;
        }
        throw e;
    }
    return undefined;
}

/** A small full file: both decks complete, the given records. */
function fullFile(records: SwuRecord[], extraSections = ''): SwuPgnFile {
    const text = ['[Game "SWU-PGN/0.1"]', '[Visibility "full"]', '[Steps "decision"]', '[GameId "t"]', '[Date "2026-11-03T12:00:00Z"]',
        '[CardPool "SOR"]', '[Engine "t@0"]',
        '[P1Id "sha256:91f2049e8d2099e727801519bfa488ad5db4edcdde37ed9c8769abe0a10396f1"]',
        '[P2Id "sha256:23c0c1f42e0c03a276c7a337804026b4f5e2314cf50971e2747dd24100673030"]',
        '[P1 "Player 1"]', '[P2 "Player 2"]', '[Result "Incomplete"]', '[Reason "x"]', '[Rounds "1"]',
        '[P1Leader "SOR#005"]', '[P2Leader "SOR#010"]', '[P1Base "SOR#026"]', '[P2Base "SOR#029"]', '[Seed "s"]',
        extraSections,
        '%%% DECKS',
        '{"p":1,"leaders":["SOR#005"],"base":"SOR#026","complete":true,"main":[["SOR#095",3],["SOR#046",3]],"order":["SOR#095"]}',
        '{"p":2,"leaders":["SOR#010"],"base":"SOR#029","complete":true,"main":[["SOR#130",3],["SOR#201",3]],"sideboard":[["SOR#140",1]]}',
        '%%% RECORDS', ...records.map((r) => JSON.stringify(r)), ''].join('\n');
    return parse(text);
}

const BOARD: SwuRecord[] = [
    { t: 'create', e: 1, zone: 'base', owner: 1, card: 'SOR#026', a: { kind: 'base', damage: 0, hp: 30 } },
    { t: 'create', e: 2, zone: 'base', owner: 2, card: 'SOR#029', a: { kind: 'base', damage: 0, hp: 28 } },
];

/**
 * The small full files the unit tests below redact, by name. The last test redacts every one of
 * them that validates as `valid` in all three views, and holds the output to `valid` too ([R-15]).
 */
const CASES: Record<string, { records: SwuRecord[]; extra?: string }> = {
    anonymousAttrs: { records: [...BOARD,
        { t: 'create', e: 3, zone: 'resource', owner: 1, card: 'SOR#046', to: [1], a: { exhausted: false, cost: 2, power: 3, x_note: 'n', zzz: 1 } },
        { t: 'step', seq: 0 },
        { t: 'set', e: 3, a: { exhausted: true, x_note: 'm', cost: 3 } },
        { t: 'step', seq: 1 }] },
    refs: { records: [...BOARD,
        { t: 'create', e: 3, zone: 'hand', owner: 1, card: 'SOR#046', to: [1] },
        { t: 'create', e: 4, zone: 'ground', owner: 1, card: 'SOR#095', a: { kind: 'unit', exhausted: false } },
        { t: 'create', e: 5, owner: 1, to: 'all', a: { kind: 'effect', src: 4, targets: [3, 4, 'p2'], duration: 'phase', ability: 'x', text: 'buff' } },
        { t: 'set', e: 5, a: { src: 3, text: 'now from hand', duration: 'round' } },
        { t: 'set', e: 5, a: { src: 3 } },
        { t: 'step', seq: 0 }] },
    effectExtras: { records: [...BOARD,
        { t: 'create', e: 3, zone: 'ground', owner: 1, card: 'SOR#095', a: { kind: 'unit', exhausted: false, copyOf: 'SOR#046' } },
        { t: 'create', e: 4, owner: 1, to: 'all', a: { kind: 'effect', src: 3, targets: [3], duration: 'phase', x_writer: 'z', cost: 2 } },
        { t: 'set', e: 4, a: { x_more: 1 } },
        { t: 'set', e: 4, a: { duration: 'round', x_more: 2 } },
        { t: 'step', seq: 0 }] },
    forget: { records: [...BOARD,
        { t: 'create', e: 3, zone: 'hand', owner: 1, card: 'SOR#046', to: [1] },
        { t: 'create', e: 4, zone: 'hand', owner: 1, card: 'SOR#095', to: [1] },
        { t: 'step', seq: 0 },
        { t: 'reveal', e: 3, card: 'SOR#046', to: [2] },
        { t: 'set', e: 4, zone: 'resource', a: { exhausted: false } },
        { t: 'set', e: 3, zone: 'ground', a: { kind: 'unit' } },
        { t: 'step', seq: 1 }] },
    blockText: { records: [...BOARD,
        { t: 'create', e: 3, zone: 'hand', owner: 1, card: 'SOR#046', to: [1] },
        { t: 'block', id: 1, kind: 'look', p: 1, targets: [3, 'p1'], text: 'Consular Security Force' },
        { t: 'block', id: 2, kind: 'name', p: 1, src: 3, text: 'Wampa' },
        { t: 'block', id: 3, kind: 'look', p: 1, targets: [1], text: 'kept' },
        { t: 'step', seq: 0 }] },
    parentRel: { records: [...BOARD,
        { t: 'create', e: 3, zone: 'hand', owner: 1, card: 'SOR#046', to: [1] },
        { t: 'create', e: 4, zone: 'hand', owner: 1, parent: 3, rel: 'attached', card: 'SOR#095', to: 'all' },
        { t: 'step', seq: 0 }] },
    unknownSections: { records: [...BOARD, { t: 'x_thing', e: 1 } as unknown as SwuRecord, { t: 'step', seq: 0 }],
        extra: '\n%%% STORY\nP1 holds Wampa\n\n%%% X_EXTRA\nsecret\n\n%%% ANNOTATIONS\n{"seq":0,"text":"hi"}\n' },
};

const fullCase = (name: string): SwuPgnFile => fullFile(CASES[name].records, CASES[name].extra);

const created = (file: SwuPgnFile): CreateRecord[] => file.records.filter((r): r is CreateRecord => r.t === 'create');

describe('redact', function () {
    describe('the conformance vectors', function () {
        for (const vector of manifest.vectors) {
            for (const { profile, view } of VIEWS) {
                describe(`${vector.name} → ${profile}`, function () {
                    let out: SwuPgnFile;

                    beforeAll(function () {
                        out = redact(parse(read(`${vector.name}.full.swupgn`)), view);
                    });

                    it('full → p1 / p2 / public equals each vector, byte for byte after serialize', function () {
                        expect(serialize(out)).toBe(read(`${vector.name}.${profile}.swupgn`));
                    });

                    it('the output validates as valid', function () {
                        const report = validate(serialize(out));
                        expect(report.issues).toEqual([]);
                        expect(report.level).toBe('valid');
                    });

                    it('never reuses an output id: ids are 1..n in first-use order', function () {
                        const ids = created(out).map((r) => r.e);
                        expect(ids).toEqual(ids.map((_e, i) => i + 1));
                    });

                    it('holds no card whose to lacks the viewer', function () {
                        for (const r of out.records) {
                            if ((r.t === 'create' || r.t === 'reveal') && r.card !== undefined) {
                                const to = r.to ?? 'all';
                                expect(to === 'all' || (view !== 'public' && to.includes(view))).toBe(true, JSON.stringify(r));
                            }
                        }
                    });
                });
            }
        }

        it('hand-loss-x and hand-loss-u redact to the same p2 and public bytes', function () {
            for (const view of [2, 'public'] as View[]) {
                const x = serialize(redact(parse(read('hand-loss-x.full.swupgn')), view));
                const u = serialize(redact(parse(read('hand-loss-u.full.swupgn')), view));
                expect(x === u).toBe(true, `view ${view}`);
            }
        });
    });

    it('throws not-full on a perspective input', function () {
        for (const profile of ['p1', 'p2', 'public']) {
            const file = parse(read(`tiny.${profile}.swupgn`));
            expect(codeOf(() => redact(file, 1))).toBe('not-full');
            expect(codeOf(() => redact(file, 'public'))).toBe('not-full');
        }
    });

    it('drops unknown and x_ attributes on anonymous entities and on known ones alike', function () {
        const full = fullCase('anonymousAttrs');
        const p2 = redact(full, 2);
        expect(p2.records[2] as unknown).toEqual({ t: 'create', e: 3, zone: 'resource', owner: 1, to: [1], a: { exhausted: false } });
        expect(p2.records[4] as unknown).toEqual({ t: 'set', e: 3, a: { exhausted: true } });
        const p1 = redact(full, 1);
        expect(p1.records[2] as unknown).toEqual({ t: 'create', e: 3, zone: 'resource', owner: 1, card: 'SOR#046', to: [1], a: { exhausted: false, cost: 2, power: 3 } });
        expect(p1.records[4] as unknown).toEqual({ t: 'set', e: 3, a: { exhausted: true, cost: 3 } });
    });

    it('[R-11] keeps only registered header tags, and drops x_ attributes of g, p1 and p2 (an extension never survives redaction)', function () {
        let text = read('tiny.full.swupgn');
        text = text.replace('[Seed', '[XExamplewriterDeckId "deck-p2-SOR#201-HMW#101"]\n[Seed');
        text = text.replace('{"t":"set","e":"p2","a":{"deckCount":45', '{"t":"set","e":"p2","a":{"x_examplewriter_deckName":"p2 holds Bodhi","deckCount":45');
        text = text.replace('{"t":"set","e":"g","a":{', '{"t":"set","e":"g","a":{"x_examplewriter_table":"t1",');
        const full = parse(text);
        expect(validate(text).level).toBe('valid');
        for (const view of [1, 2, 'public'] as View[]) {
            const out = redact(full, view);
            const written = serialize(out);
            expect(written).not.toContain('deck-p2', `view ${view}`);
            expect(written).not.toContain('p2 holds Bodhi', `view ${view}`);
            expect(written).not.toContain('x_examplewriter', `view ${view}`);
            expect(Object.keys(out.header).filter((t) => t.startsWith('X'))).toEqual([], `view ${view}`);
            expect(validate(written).level).toBe('valid', `view ${view}`);
        }
    });

    it('a known card bounced to the opponent hand keeps its id; after it goes on top of the deck the viewer has no entity', function () {
        const p2 = redact(parse(read('known-in-hand.full.swupgn')), 2);
        const played = created(p2).find((r) => r.card === 'SOR#095') as CreateRecord;
        expect(played).toBeDefined();
        const bounce = p2.records.find((r) => r.t === 'set' && r.e === played.e && r.zone === 'hand');
        expect(bounce).toBeDefined('the bounce is a set of the same entity');
        expect(p2.records.some((r) => r.t === 'remove' && r.e === played.e)).toBe(true);
        const board = apply(p2.records);
        expect(Object.values(board.entities).filter((e) => e.card === 'SOR#095')).toEqual([]);
        expect(created(p2).filter((r) => r.card === 'SOR#095').length).toBe(1, 'the card drawn again later is not known to p2');
    });

    it('drops ref attribute values pointing at unmaterialized entities, and the words with them: omitted in a create, null in a set', function () {
        const full = fullCase('refs');
        const p2 = redact(full, 2);
        expect(p2.records.slice(BOARD.length) as unknown).toEqual([
            { t: 'create', e: 3, zone: 'ground', owner: 1, card: 'SOR#095', a: { kind: 'unit', exhausted: false } },
            { t: 'create', e: 4, owner: 1, to: 'all', a: { kind: 'effect', src: 3, targets: [3, 'p2'], duration: 'phase' } },
            { t: 'set', e: 4, a: { src: null, duration: 'round', text: null } },
            { t: 'set', e: 4, a: { src: null } },
            { t: 'step', seq: 0 },
        ]);
        expect(apply(p2.records).entities['4'].a as unknown).toEqual({ kind: 'effect', targets: [3, 'p2'], duration: 'round' });
        const p1 = redact(full, 1);
        expect(p1.records.slice(BOARD.length + 2) as unknown).toEqual(full.records.slice(BOARD.length + 2));
    });

    it('keeps on an effect only kind and the attributes registered for effects', function () {
        const full = fullCase('effectExtras');
        for (const view of [1, 2, 'public'] as View[]) {
            expect(redact(full, view).records.slice(BOARD.length) as unknown).toEqual([
                { t: 'create', e: 3, zone: 'ground', owner: 1, card: 'SOR#095', a: { kind: 'unit', exhausted: false, copyOf: 'SOR#046' } },
                { t: 'create', e: 4, owner: 1, to: 'all', a: { kind: 'effect', src: 3, targets: [3], duration: 'phase' } },
                { t: 'set', e: 4, a: { duration: 'round' } },
                { t: 'step', seq: 0 },
            ], `view ${view}`);
        }
    });

    it('forgets every known card of a hidden hand on a face-down departure, and knows a forgotten card again when it enters a public zone', function () {
        expect(redact(fullCase('forget'), 2).records.slice(BOARD.length) as unknown).toEqual([
            { t: 'step', seq: 0 },
            { t: 'create', e: 3, zone: 'hand', owner: 1, card: 'SOR#046', to: [1, 2] },
            { t: 'remove', e: 3 },
            { t: 'create', e: 4, zone: 'resource', owner: 1, to: [1], a: { exhausted: false } },
            { t: 'create', e: 5, zone: 'ground', owner: 1, card: 'SOR#046', to: [1, 2], a: { kind: 'unit' } },
            { t: 'step', seq: 1 },
        ]);
    });

    it('[R-09] drops the text of every block except the chosen name of a name block, whatever references are kept', function () {
        const full = fullCase('blockText');
        expect(redact(full, 2).records.slice(BOARD.length) as unknown).toEqual([
            { t: 'block', id: 1, kind: 'look', p: 1, targets: ['p1'] },
            { t: 'block', id: 2, kind: 'name', p: 1, text: 'Wampa' },
            { t: 'block', id: 3, kind: 'look', p: 1, targets: [1] },
            { t: 'step', seq: 0 },
        ]);
        expect(redact(full, 1).records.slice(BOARD.length + 1, BOARD.length + 3) as unknown).toEqual([
            { t: 'block', id: 1, kind: 'look', p: 1, targets: [3, 'p1'] },
            { t: 'block', id: 2, kind: 'name', p: 1, src: 3, text: 'Wampa' },
        ]);
    });

    it('[R-09] keeps the option a choice block chose, in every view, unless one of its references was dropped', function () {
        // tiny: P2 chooses "Top of the deck" for a card in play, and the block's src is known to everyone
        for (const view of [1, 2, 'public'] as View[]) {
            const written = serialize(redact(parse(read('tiny.full.swupgn')), view));
            expect(written.split('\n').filter((l) => l.includes('"kind":"choice"'))
                .map((l) => JSON.parse(l).text)).withContext(String(view))
                .toEqual(['Top of the deck']);
            expect(validate(written).level).toBe('valid');
        }
        // the same choice asked by a card only seat 1 can see: its label is that card's wording, so it goes with the reference
        const hidden = fullFile([...BOARD,
            { t: 'create', e: 3, zone: 'hand', owner: 1, card: 'SOR#095', to: [1] },
            { t: 'block', id: 1, kind: 'choice', p: 1, src: 3, text: 'Deal 2 damage' },
            { t: 'block', id: 2, kind: 'choice', p: 1, text: 'Yes' },
            { t: 'step', seq: 0 }]);
        const blocks = (view: View) => redact(hidden, view).records.filter((r) => r.t === 'block');
        expect(blocks(1)).toEqual([
            jasmine.objectContaining({ id: 1, src: 3, text: 'Deal 2 damage' }), jasmine.objectContaining({ id: 2, text: 'Yes' }),
        ]);
        for (const view of [2, 'public'] as View[]) {
            const [asked, plain] = blocks(view) as unknown as Record<string, unknown>[];
            expect(Object.keys(asked).sort()).withContext(String(view))
                .toEqual(['id', 'kind', 'p', 't']);
            expect(plain.text).toBe('Yes');
        }
    });

    it('[R-09] keeps by and how, keeps the name of an ability whose source the viewer knows, and drops ability and text with a dropped reference', function () {
        const full = fullFile([...BOARD,
            { t: 'create', e: 3, zone: 'ground', owner: 1, card: 'SOR#095', a: { kind: 'unit' } },
            { t: 'create', e: 4, zone: 'hand', owner: 1, card: 'SOR#046', to: [1] },
            { t: 'block', id: 1, kind: 'trigger', p: 1, src: 3, ability: 'whenPlayed', text: 'When Played' },
            { t: 'block', id: 2, kind: 'trigger', p: 1, src: 4, ability: 'fromHand', text: 'From hand' },
            { t: 'block', id: 3, kind: 'discard', p: 2, amount: 0, by: 1, how: 'random' },
            { t: 'step', seq: 0 }] as SwuRecord[]);
        const blocks = (view: View) => redact(full, view).records.filter((r) => r.t === 'block') as unknown as Record<string, unknown>[];
        for (const view of [1, 2, 'public'] as View[]) {
            const [known, hidden, discard] = blocks(view);
            expect(known).withContext(String(view))
                .toEqual(jasmine.objectContaining({ ability: 'whenPlayed', text: 'When Played' }));
            expect(discard).toEqual({ t: 'block', id: 3, kind: 'discard', p: 2, amount: 0, by: 1, how: 'random' });
            if (view === 1) {
                expect(hidden).toEqual(jasmine.objectContaining({ ability: 'fromHand', text: 'From hand' }));
            } else {
                expect(Object.keys(hidden).sort()).toEqual(['id', 'kind', 'p', 't']);
            }
        }
    });

    it('[R-03] an effect hidden with its source is created for the viewer when a reveal widens its audience (W-31)', function () {
        const full = fullFile([...BOARD,
            { t: 'create', e: 3, zone: 'hand', owner: 1, card: 'SOR#095', to: [1] },
            { t: 'create', e: 4, owner: 1, to: [1], a: { kind: 'effect', src: 3, duration: 'phase', text: 'Costs 1 less' } },
            { t: 'step', seq: 0 },
            { t: 'reveal', e: 3, card: 'SOR#095', to: 'all' },
            { t: 'set', e: 3, zone: 'ground', a: { kind: 'unit' } },
            { t: 'reveal', e: 4, to: 'all' },
            { t: 'step', seq: 1 }] as SwuRecord[]);
        expect(validate(serialize(full)).issues).toEqual([]);
        expect(apply(full.records).entities['4'].to).toBe('all');
        expect(apply(full.records).entities['4'].card).toBeUndefined();
        for (const view of [2, 'public'] as View[]) {
            const written = serialize(redact(full, view));
            // nothing of the effect before its source is known; then the effect as it is, naming the source
            expect(written.split('\n').filter((l) => l.includes('"kind":"effect"'))).withContext(String(view))
                .toEqual(['{"t":"create","e":4,"owner":1,"to":"all","a":{"kind":"effect","src":3,"duration":"phase","text":"Costs 1 less"}}']);
            expect(validate(written).level).toBe('valid');
        }
        // the seat that knew it all along gets the reveal itself, with no card
        expect(serialize(redact(full, 1))).toContain('{"t":"reveal","e":4,"to":"all"}');
    });

    it('[R-09] drops the text of a block with no references (a pass block whose text names a hidden card)', function () {
        const lines = read('tiny.full.swupgn').split('\n');
        const i = lines.findIndex((l) => l.includes('"kind":"pass"'));
        lines[i] = lines[i].replace(/}$/, ',"text":"Passed, holding Bodhi Rook"}');
        const text = lines.join('\n');
        expect(validate(text).level).toBe('valid');
        for (const view of [1, 2, 'public'] as View[]) {
            const written = serialize(redact(parse(text), view));
            expect(written).not.toContain('Passed, holding Bodhi Rook', `view ${view}`);
            expect(validate(written).level).toBe('valid', `view ${view}`);
        }
    });

    it('refuses a parent it cannot map (parent-rel), never emitting the record without it', function () {
        const full = fullCase('parentRel');
        expect(codeOf(() => redact(full, 2))).toBe('parent-rel');
        expect(codeOf(() => redact(full, 1))).toBeUndefined();
    });

    it('copies no unknown record type, STORY, ANNOTATIONS or unknown section, and drops Seed and order', function () {
        const full = fullCase('unknownSections');
        expect(full.story).toBeDefined();
        expect(full.annotations.length).toBe(1);
        const p1 = redact(full, 1);
        expect(p1.story).toBeUndefined();
        expect(p1.annotations).toEqual([]);
        expect(p1.unknownSections).toEqual([]);
        expect(p1.records.map((r) => r.t)).toEqual(['create', 'create', 'step']);
        expect(p1.header.Seed).toBeUndefined();
        expect(p1.header.Visibility).toBe('perspective:1');
        expect(p1.decks[0] as unknown).toEqual({ p: 1, leaders: ['SOR#005'], base: 'SOR#026', complete: true, main: [['SOR#095', 3], ['SOR#046', 3]] });
        expect(p1.decks[1] as unknown).toEqual({ p: 2, leaders: ['SOR#010'], base: 'SOR#029', complete: false, main: [] });
    });

    describe('places (R-18) and full-only attributes', function () {
        // Seat 1 holds two cards and plays, takes back and replays one; seat 2 plays one of its two face-down resources.
        const places: SwuRecord[] = [...BOARD,
            { t: 'set', e: 'p1', a: { deckCount: 2, handCount: 2, deckOrder: ['SOR#046', 'SOR#095'] } },
            { t: 'set', e: 'p2', a: { deckCount: 2, handCount: 0, deckOrder: ['SOR#201', 'SOR#130'] } },
            { t: 'create', e: 3, zone: 'hand', owner: 1, card: 'SOR#095', to: [1], a: { pos: 0 } },
            { t: 'create', e: 4, zone: 'hand', owner: 1, card: 'SOR#046', to: [1], a: { pos: 1 } },
            { t: 'create', e: 5, zone: 'resource', owner: 2, card: 'SOR#130', to: [2], a: { pos: 0, exhausted: false } },
            { t: 'create', e: 6, zone: 'resource', owner: 2, card: 'SOR#201', to: [2], a: { pos: 1, exhausted: false } },
            { t: 'step', seq: 0 },
            { t: 'reveal', e: 3, card: 'SOR#095', to: 'all' },
            { t: 'set', e: 3, zone: 'ground', a: { kind: 'unit', pos: 0 } },
            { t: 'set', e: 4, a: { pos: 0 } },
            { t: 'step', seq: 1 },
            { t: 'set', e: 3, zone: 'hand', a: { pos: 1 } },
            { t: 'step', seq: 2 },
            { t: 'reveal', e: 5, card: 'SOR#130', to: 'all' },
            { t: 'set', e: 5, zone: 'ground', a: { kind: 'unit', pos: 0, exhausted: true } },
            { t: 'set', e: 6, a: { pos: 0 } },
            { t: 'step', seq: 3 },
            { t: 'set', e: 3, zone: 'ground', a: { pos: 0 } },
            { t: 'set', e: 4, a: { pos: 0 } },
            { t: 'step', seq: 4 },
        ];
        const lines = (view: View): string[] => serialize(redact(fullFile(places), view)).split('\n');

        it('the full file and all three views are valid', function () {
            expect(validate(serialize(fullFile(places))).issues).toEqual([]);
            for (const view of [1, 2, 'public'] as View[]) {
                const report = validate(serialize(redact(fullFile(places), view)));
                expect(report.issues).withContext(String(view))
                    .toEqual([]);
                expect(report.level).withContext(String(view))
                    .toBe('valid');
            }
        });

        it('never copies deckOrder, in a create or a set, and writes no null for it', function () {
            for (const view of [1, 2, 'public'] as View[]) {
                const out = lines(view);
                expect(out.some((l) => l.includes('deckOrder'))).withContext(String(view))
                    .toBeFalse();
                expect(out).toContain('{"t":"set","e":"p1","a":{"deckCount":2,"handCount":2}}');
            }
        });

        it('gives a face-down resource its place, keeps it when the card is revealed where it lies, and moves the row up', function () {
            const out = lines(1);
            // anonymous: no card, its own seat as audience, place and exhausted only
            expect(out).toContain('{"t":"create","e":5,"zone":"resource","owner":2,"to":[2],"a":{"pos":0,"exhausted":false}}');
            expect(out).toContain('{"t":"create","e":6,"zone":"resource","owner":2,"to":[2],"a":{"pos":1,"exhausted":false}}');
            // revealed in place: removed and created again, in the same place ([R-03])
            const reveal = out.indexOf('{"t":"remove","e":5}');
            expect(out[reveal + 1]).toBe('{"t":"create","e":7,"zone":"resource","owner":2,"card":"SOR#130","to":"all","a":{"pos":0,"exhausted":false}}');
            // it moves to place 0 of the arena: the place the viewer's board holds does not change, so the set carries none
            expect(out[reveal + 2]).toBe('{"t":"set","e":7,"zone":"ground","a":{"kind":"unit","exhausted":true}}');
            // the other face-down resource moves up: an anonymous entity's place is public
            expect(out[reveal + 3]).toBe('{"t":"set","e":6,"a":{"pos":0}}');
        });

        it('gives no place to a card in a hand that is not the viewer\'s: none when it is revealed there, null when it moves in, a place again when it comes out', function () {
            for (const view of [2, 'public'] as View[]) {
                const out = lines(view);
                const id = 5;
                // revealed while still in seat 1's hand: created with no place, and it had no other attribute
                expect(out).withContext(String(view))
                    .toContain(`{"t":"create","e":${id},"zone":"hand","owner":1,"card":"SOR#095","to":"all"}`);
                // played: its place in the arena is new to the viewer
                expect(out).toContain(`{"t":"set","e":${id},"zone":"ground","a":{"kind":"unit","pos":0}}`);
                // taken back into the hand: the place the viewer held is deleted, and the hand place is never written
                expect(out).toContain(`{"t":"set","e":${id},"zone":"hand","a":{"pos":null}}`);
                // replayed: a place again
                expect(out).toContain(`{"t":"set","e":${id},"zone":"ground","a":{"pos":0}}`);
                // the other hand card's moves within the hidden hand emit nothing
                expect(out.filter((l) => l.includes('"zone":"hand"')).length).toBe(2);
            }
        });

        it('keeps every place of the viewer\'s own hand', function () {
            const out = lines(1);
            expect(out).toContain('{"t":"create","e":3,"zone":"hand","owner":1,"card":"SOR#095","to":[1],"a":{"pos":0}}');
            // hand place 0 to arena place 0: nothing to write for pos
            expect(out).toContain('{"t":"set","e":3,"zone":"ground","a":{"kind":"unit"}}');
            expect(out).toContain('{"t":"set","e":4,"a":{"pos":0}}');
            expect(out).toContain('{"t":"set","e":3,"zone":"hand","a":{"pos":1}}');
        });
    });

    it('does not change its input', function () {
        const text = read('attachments.full.swupgn');
        const file = parse(text);
        redact(file, 2);
        expect(serialize(file)).toBe(text);
    });

    it('[R-15] redacts every unit-test input that validates as valid to valid output in all three views', function () {
        const valid = Object.keys(CASES).filter((name) => validate(serialize(fullCase(name))).level === 'valid');
        expect(valid).toEqual(jasmine.arrayContaining(['anonymousAttrs', 'refs', 'effectExtras', 'forget', 'unknownSections']));
        for (const name of valid) {
            for (const view of [1, 2, 'public'] as View[]) {
                const report = validate(serialize(redact(fullCase(name), view)));
                expect(report.issues.filter((i) => i.severity !== 'warning')).toEqual([], `${name} → ${view}`);
                expect(report.level).toBe('valid', `${name} → ${view}`);
            }
        }
    });
});

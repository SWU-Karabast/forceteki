import ts from 'typescript';
import vm from 'vm';
import type { IOfficialCard, SetCode, TraitNameTranslations } from '../../../../card-data/defineCard';
import { ChecksumStatus, checkChecksum, withChecksum } from '../../../../scripts/cardData/checksum';
import {
    checkOfficialCard, checkSets, checkTraitNames, officialCardPath, renderOfficialCard, renderSets, renderTraitNames, setsOf
} from '../../../../scripts/cardData/officialFiles';

/** Runs a file of card-data/official as generation would load it, and returns its default export. */
function load(fileText: string): unknown {
    const { outputText } = ts.transpileModule(fileText, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } });
    const identity = (value: unknown) => value;
    const moduleExports: Record<string, unknown> = {};
    const module = { exports: moduleExports };
    vm.runInNewContext(outputText, {
        module,
        exports: moduleExports,
        require: () => ({ defineCard: identity, defineSets: identity, defineTraitNames: identity }),
    });
    return module.exports.default;
}

describe('Card data official files', function() {
    const luke: IOfficialCard = {
        id: '2579145458',
        title: 'Luke Skywalker',
        subtitle: 'Faithful Friend',
        type: 'leader',
        unique: true,
        cost: 6,
        power: 4,
        hp: 7,
        arena: 'ground',
        aspects: ['heroism', 'vigilance'],
        traits: ['force', 'rebel'],
        keywords: [],
        text: 'Action [1 resource, Exhaust]: Give a Shield token to a Heroism unit you played this phase.',
        deployBox: 'On Attack: You may give another unit a Shield token.',
        epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
        printings: [{ set: 'SOR', number: 5 }, { set: 'TS26', number: 12 }],
    };

    describe('a card record', function() {
        it('is written so that loading it gives the same record', function() {
            expect(load(renderOfficialCard(luke))).toEqual(luke);
        });

        it('keeps quotes, backslashes and line breaks in its text', function() {
            const card: IOfficialCard = {
                ...luke,
                title: 'Benthic “Two Tubes”',
                text: 'Thrawn\'s plan: "a \\ b"\nOn Attack: Draw a card.\u2028',
            };

            expect(load(renderOfficialCard(card))).toEqual(card);
        });

        it('leaves out the fields it does not have', function() {
            const event: IOfficialCard = { id: '0000000001', title: 'Pounce', type: 'event', cost: 2, aspects: ['aggression'], traits: ['tactic'], keywords: [], printings: [{ set: 'LOF', number: 224 }] };
            const fileText = renderOfficialCard(event);

            expect(fileText).not.toContain('subtitle');
            expect(fileText).not.toContain('power');
            expect(fileText).not.toContain('unique');
            expect(load(fileText)).toEqual(event);
        });

        it('starts with a header and a checksum line that matches its content', function() {
            const lines = renderOfficialCard(luke).split('\n');

            expect(lines[0]).toContain('Do not edit');
            expect(lines[1]).toMatch(/^\/\/ checksum: [0-9a-f]{16}$/);
            expect(checkChecksum(renderOfficialCard(luke))).toBe(ChecksumStatus.Valid);
        });

        it('is named after its first printing and its title', function() {
            expect(officialCardPath(luke)).toBe('SOR/005-luke-skywalker-faithful-friend.ts');
        });

        it('cannot be written with a field of the wrong kind', function() {
            const card = { ...luke, cost: '6' } as unknown as IOfficialCard;

            expect(() => renderOfficialCard(card)).toThrowError(/cost/);
        });

        it('cannot be written with a field its type does not have', function() {
            const event: IOfficialCard = { id: '0000000001', title: 'Pounce', type: 'event', cost: 2, arena: 'ground', aspects: ['aggression'], traits: ['tactic'], keywords: [], printings: [{ set: 'LOF', number: 224 }] };

            expect(() => renderOfficialCard(event)).toThrowError(/has a arena, which a card of type event does not have/);
        });

        it('cannot be written with a list out of alphabetical order, so a reordering by FFG changes no file', function() {
            expect(() => renderOfficialCard({ ...luke, aspects: ['vigilance', 'heroism'] })).toThrowError(/has aspects that are not in alphabetical order/);
        });

        it('cannot be written with a trait or keyword the engine does not know', function() {
            expect(() => renderOfficialCard({ ...luke, traits: ['forse'] } as unknown as IOfficialCard)).toThrowError(/traits that is not a list of traits/);
            expect(() => renderOfficialCard({ ...luke, keywords: ['raid 2'] } as unknown as IOfficialCard)).toThrowError(/keywords that is not a list of keywords/);
        });

        it('writes its translated titles after its title, so that loading it gives the same record', function() {
            const card: IOfficialCard = { ...luke, translatedTitles: { de: 'Luke Himmelsläufer', es: 'Lucas Caminacielos', fr: 'Luke l\'Ami' } };
            const fileText = renderOfficialCard(card);

            expect(fileText).toContain('    subtitle: \'Faithful Friend\',\n    translatedTitles: { de: \'Luke Himmelsläufer\', es: \'Lucas Caminacielos\', fr: \'Luke l\\\'Ami\' },\n');
            expect(load(fileText)).toEqual(card);
        });

        it('cannot be written with translated titles that are empty, out of order, or in a language the cards are not printed in', function() {
            for (const translatedTitles of [{}, { fr: '' }, { fr: 'a', de: 'b' }, { pt: 'a' }]) {
                expect(() => renderOfficialCard({ ...luke, translatedTitles } as unknown as IOfficialCard))
                    .withContext(JSON.stringify(translatedTitles))
                    .toThrowError(/has a translatedTitles that is not names by language/);
            }
        });
    });

    describe('the checksum', function() {
        const fileText = withChecksum('// header', 'export default 1;\n');

        it('fails once the content is edited', function() {
            expect(checkChecksum(fileText.replace('1', '2'))).toBe(ChecksumStatus.Mismatch);
        });

        it('does not count line endings', function() {
            expect(checkChecksum(fileText.replace(/\n/g, '\r\n'))).toBe(ChecksumStatus.Valid);
        });

        it('is missing from a file without the line', function() {
            expect(checkChecksum('// header\nexport default 1;\n')).toBe(ChecksumStatus.Missing);
        });
    });

    describe('checking a record that was read', function() {
        it('finds nothing wrong with a well-formed record in its place', function() {
            expect(checkOfficialCard(luke, 'SOR/005-luke-skywalker-faithful-friend.ts')).toEqual([]);
        });

        it('reports a record that is not where its printing and title put it', function() {
            expect(checkOfficialCard(luke, 'SOR/006-luke-skywalker-faithful-friend.ts'))
                .toEqual(['should be named SOR/005-luke-skywalker-faithful-friend.ts, after its first printing and title']);
        });

        it('reports unknown, missing and malformed fields', function() {
            const { printings: _, ...withoutPrintings } = luke;
            const problems = checkOfficialCard({ ...withoutPrintings, id: '42', colour: 'red', aspects: ['heroic'] }, 'SOR/005-x.ts');

            expect(problems).toContain('has an unknown field colour');
            expect(problems).toContain('has no printings');
            expect(problems.some((problem) => problem.startsWith('has a id that is not a string of 10 digits'))).toBeTrue();
            expect(problems.some((problem) => problem.startsWith('has a aspects that is not a list of aspects'))).toBeTrue();
        });

        it('reports a printing in a set the server does not know', function() {
            const problems = checkOfficialCard({ ...luke, printings: [{ set: 'SKX', number: 5 }] }, 'SKX/005-luke-skywalker-faithful-friend.ts');

            expect(problems.some((problem) => problem.startsWith('has a printings that is not a non-empty list of printings'))).toBeTrue();
        });

        it('accepts negative power and HP, as an upgrade can have', function() {
            const upgrade: IOfficialCard = { id: '0000000002', title: 'Perilous Position', type: 'upgrade', cost: 1, power: -1, hp: -1, aspects: [], traits: ['condition'], keywords: [], printings: [{ set: 'SOR', number: 50 }] };

            expect(checkOfficialCard(upgrade, officialCardPath(upgrade))).toEqual([]);
        });
    });

    describe('the sets', function() {
        const sets: SetCode[] = ['SOR', 'SKY'];

        it('are written so that loading them gives the same sets', function() {
            expect(load(renderSets(sets))).toEqual(sets);
            expect(checkChecksum(renderSets(sets))).toBe(ChecksumStatus.Valid);
        });

        it('may not list a set twice', function() {
            expect(checkSets([...sets, sets[0]])).toEqual(['lists SOR more than once']);
        });

        it('may only list sets the server knows', function() {
            expect(checkSets(['SOR', 'SKX'])).toEqual([jasmine.stringMatching(/^has a set that is not an upper-case set code the server knows .*: "SKX"$/)]);
        });

        it('are those the records have printings in, in release order, as SwuSetId lists them', function() {
            const other: IOfficialCard = { ...luke, printings: [{ set: 'SKY', number: 3 }, { set: 'SHD', number: 1 }] };

            expect(setsOf([other, luke])).toEqual(['SOR', 'SHD', 'TS26', 'SKY']);
        });
    });

    describe('the trait names', function() {
        const traitNames: TraitNameTranslations = {
            'bounty hunter': { de: 'Kopfgeldjäger', fr: 'Chasseur de Primes' },
            trooper: { it: 'Soldato' },
        };

        it('are written, quoted, so that loading them gives the same names', function() {
            const fileText = renderTraitNames(traitNames);

            expect(fileText).toContain('    \'trooper\': { it: \'Soldato\' },\n');
            expect(load(fileText)).toEqual(traitNames);
            expect(checkChecksum(fileText)).toBe(ChecksumStatus.Valid);
        });

        it('may only name traits the engine knows, in alphabetical order', function() {
            expect(checkTraitNames({ trooper: { it: 'Soldato' }, 'bounty hunter': { de: 'Kopfgeldjäger' } })).toEqual(['has traits out of alphabetical order']);
            expect(checkTraitNames({ troopers: { it: 'Soldati' } })).toEqual([jasmine.stringMatching(/^has names for "troopers", which is not a trait the engine knows/)]);
            expect(() => renderTraitNames({ trooper: {} })).toThrowError(/has names for trooper that are not names by language/);
        });
    });
});

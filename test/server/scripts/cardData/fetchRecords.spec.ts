import type { IMockCard, IOfficialCard, SetCode, TraitNameTranslations } from '../../../../card-data/defineCard';
import {
    asSources, checkCommittedSetsInResponse, chooseRecords, compareCardData, compareRecords, compareSets, compareTraitNames, emptyFetchReport,
    filterKnownSets, findUnchangedRecordFiles, mapRecords, mapTraitNames
} from '../../../../scripts/cardData/fetchRecords';
import type { ICardDataSources, IGeneratedCardData } from '../../../../scripts/cardData/generate';
import type { IApiPrinting } from '../../../../scripts/cardData/officialApi';
import { officialCardPath, renderOfficialCard, renderTraitNames, traitNamesFileName } from '../../../../scripts/cardData/officialFiles';
import type { IOfficialFilesPlan } from '../../../../scripts/cardData/officialFolder';

function printing(recordId: string, cardUID: string | null, title: string, set: string, number: number): IApiPrinting {
    return {
        id: `${set}-${number}`,
        cardNumber: number,
        set: { id: set, code: set, name: set, releaseDate: null },
        card: {
            id: recordId,
            cardUID,
            title,
            subtitle: null,
            unique: false,
            cost: 2,
            power: 2,
            hp: 2,
            aspects: [],
            traits: [],
            keywords: [],
            types: [{ id: 'unit', slug: 'unit', name: 'Unit' }],
            arenas: [{ id: 'ground', slug: 'ground', name: 'Ground' }],
            abilityText_html: null,
            auxiliaryText_html: null,
            reverse: null,
        },
    };
}

function record(id: string, title: string, number: number, fields: Partial<IOfficialCard> = {}): IOfficialCard {
    return { id, title, type: 'unit', cost: 2, power: 2, hp: 2, arena: 'ground', aspects: [], traits: [], keywords: [], printings: [{ set: 'SOR', number }], ...fields };
}

function sourcesOf(records: IOfficialCard[], mocks: IMockCard[] = [], sets: SetCode[] = [], traitNames: TraitNameTranslations = {}): ICardDataSources {
    return {
        officialCards: records.map((value) => ({ path: `card-data/official/${value.id}.ts`, value })),
        sets,
        traitNames,
        mocks: mocks.map((value) => ({ path: 'card-data/mocks/x.ts', value })),
        mockReprints: [],
    };
}


describe('Fetching card data', function() {
    describe('reading the response', function() {
        it('keeps the printings in sets the server knows, and notes the others', function() {
            const report = emptyFetchReport();

            const kept = filterKnownSets([printing('a', '1', 'Wampa', 'SOR', 1), printing('a', '1', 'Wampa', 'PROMO', 1)], report);

            expect(kept.map((kept) => kept.set.code)).toEqual(['SOR']);
            expect(report.notes).toEqual(['1 printing(s) in set PROMO skipped: it is not in SwuSetId. To include it, add it in server/utils/deck/SwuSetData.ts and fetch again']);
        });

        it('gives each card record its printings once, oldest set first', function() {
            const printings = [
                printing('a', '1', 'Wampa', 'SHD', 3),
                printing('a', '1', 'Wampa', 'SOR', 9),
                printing('a', '1', 'Wampa', 'SOR', 9),
                printing('b', '2', 'Battlefield Marine', 'SOR', 10),
            ];

            const records = mapRecords(printings, {}, emptyFetchReport());

            expect(records.map((mapped) => [mapped.id, mapped.printings])).toEqual([
                ['0000000001', [{ set: 'SOR', number: 9 }, { set: 'SHD', number: 3 }]],
                ['0000000002', [{ set: 'SOR', number: 10 }]],
            ]);
        });

        it('leaves out a card record FFG has not given a cardUID yet, and lists it', function() {
            const report = emptyFetchReport();
            const printings = [printing('a', '1', 'Wampa', 'SOR', 9), printing('b', null, 'Kylo Ren', 'SKY', 3), printing('c', '', 'Rey', 'SKY', 14)];

            expect(mapRecords(printings, {}, report).map((mapped) => mapped.id)).toEqual(['0000000001']);
            expect(report.incomplete).toEqual(['kylo-ren (SKY_003)', 'rey (SKY_014)']);
        });

        it('gives each card record its titles in the other languages, by the record\'s id', function() {
            const printings = [printing('a', '1', 'Vanquish', 'SOR', 9), printing('b', '2', 'Wampa', 'SOR', 10)];

            const records = mapRecords(printings, { fr: { a: 'Triompher', b: 'Wampa' }, de: { a: 'Bezwingen' } }, emptyFetchReport());

            expect(records.map((mapped) => mapped.translatedTitles)).toEqual([{ de: 'Bezwingen', fr: 'Triompher' }, undefined]);
        });

        it('fails for two card records with the same cardUID', function() {
            const printings = [printing('a', '1', 'Wampa', 'SOR', 9), printing('b', '1', 'Wampa', 'SOR', 10)];

            expect(() => mapRecords(printings, {}, emptyFetchReport())).toThrowError(/same cardUID: 0000000001/);
        });
    });

    describe('reading the trait names', function() {
        const english = { 'bounty-hunter': 'Bounty Hunter', jedi: 'Jedi', 'new-trait': 'New Trait' };

        it('keeps each trait\'s names that differ from English, by the trait as the card data names it, in alphabetical order', function() {
            const report = emptyFetchReport();

            const traitNames = mapTraitNames({
                en: english,
                fr: { 'bounty-hunter': 'Chasseur de Primes', jedi: 'Jedi' },
                de: { 'bounty-hunter': 'Kopfgeldjäger', jedi: 'Jedi' },
                es: {},
                it: { jedi: 'Jedi', 'new-trait': 'Nuovo' },
            }, report);

            expect(traitNames).toEqual({ 'bounty hunter': { de: 'Kopfgeldjäger', fr: 'Chasseur de Primes' } });
        });

        it('leaves out, and notes, a trait the engine does not know', function() {
            const report = emptyFetchReport();

            mapTraitNames({ en: english, fr: {}, de: {}, es: {}, it: {} }, report);

            expect(report.notes).toEqual([jasmine.stringMatching(/^FFG lists the trait New Trait, which the Trait enum .* does not have/)]);
        });
    });

    describe('choosing the records to commit', function() {
        const committed = record('0000000001', 'Wampa', 9);

        it('takes FFG\'s records', function() {
            const fetched = record('0000000001', 'Wampa', 9, { hp: 5 });

            expect(chooseRecords([fetched], sourcesOf([committed]), emptyFetchReport())).toEqual([fetched]);
        });

        it('leaves a card that is still mocked as it was, by name or by printing, and lists it', function() {
            const report = emptyFetchReport();
            const mocks: IMockCard[] = [
                { title: 'Wampa', type: 'unit', unique: false, printing: { set: 'SKY', number: 1 } },
                { title: 'Another Name', type: 'unit', unique: false, printing: { set: 'SOR', number: 10 } },
            ];
            const fetched = [record('0000000001', 'Wampa', 9, { hp: 5 }), record('0000000002', 'Battlefield Marine', 10)];

            const chosen = chooseRecords(fetched, sourcesOf([committed], mocks), report);

            expect(chosen).toEqual([committed]);
            expect(report.stillMocked).toEqual(['wampa (SOR_009)', 'battlefield-marine (SOR_010)']);
        });

        it('keeps a committed record FFG no longer lists, and lists it', function() {
            const report = emptyFetchReport();

            const chosen = chooseRecords([], sourcesOf([committed]), report);

            expect(chosen).toEqual([committed]);
            expect(report.missing).toEqual(['card-data/official/0000000001.ts (wampa, 0000000001)']);
        });

        it('removes a committed record FFG now lists under another id, every printing of it, and lists it', function() {
            const report = emptyFetchReport();
            const rekeyed = record('0000000099', 'Wampa', 9);

            const chosen = chooseRecords([rekeyed], sourcesOf([committed]), report);

            expect(chosen).toEqual([rekeyed]);
            expect(report.replaced).toEqual(['card-data/official/0000000001.ts (wampa, 0000000001): FFG lists its printings under 0000000099 now']);
            expect(report.missing).toEqual([]);
        });

        it('keeps a committed record while FFG lists only some of its printings elsewhere', function() {
            const report = emptyFetchReport();
            const twoPrintings = record('0000000001', 'Wampa', 9, { printings: [{ set: 'SOR', number: 9 }, { set: 'SHD', number: 3 }] });

            const chosen = chooseRecords([record('0000000099', 'Wampa', 9)], sourcesOf([twoPrintings]), report);

            expect(chosen.map((chosenRecord) => chosenRecord.id)).toEqual(['0000000099', '0000000001']);
            expect(report.missing.length).toBe(1);
        });

        it('removes a committed record FFG no longer lists when --retire names it, and only then', function() {
            const report = emptyFetchReport();

            expect(chooseRecords([], sourcesOf([committed]), report, new Set(['0000000001']))).toEqual([]);
            expect(report.retired).toEqual(['card-data/official/0000000001.ts (wampa, 0000000001)']);
            expect(() => chooseRecords([committed], sourcesOf([committed]), emptyFetchReport(), new Set(['0000000001']))).toThrowError(/--retire names 0000000001/);
            expect(() => chooseRecords([], sourcesOf([committed]), emptyFetchReport(), new Set(['0000000002']))).toThrowError(/--retire names 0000000002/);
        });
    });

    describe('the sets', function() {
        const wampa = record('0000000001', 'Wampa', 9);
        const wampaPrinting = printing('a', '1', 'Wampa', 'SOR', 9);

        /** The sets `fetch-cards` writes from these printings over these committed sources, as it works them out. */
        function setsWritten(printings: IApiPrinting[], current: ICardDataSources, retire: ReadonlySet<string> = new Set(), report = emptyFetchReport()) {
            checkCommittedSetsInResponse(current, printings, retire);
            return asSources(chooseRecords(mapRecords(printings, {}, report), current, report, retire), {}, current).sets;
        }

        it('are those the records to commit have printings in, so a set comes in with its first record', function() {
            const report = emptyFetchReport();
            const mocks: IMockCard[] = [{ title: 'Kylo Ren', type: 'unit', unique: false, printing: { set: 'LAW', number: 3 } }];
            const printings = [wampaPrinting, printing('b', null, 'Rey', 'SKY', 14), printing('c', '3', 'Kylo Ren', 'LAW', 3)];

            expect(setsWritten(printings, sourcesOf([wampa], mocks, ['SOR']), new Set(), report)).toEqual(['SOR']);
            expect(report.incomplete).toEqual(['rey (SKY_014)']);
            expect(report.stillMocked).toEqual(['kylo-ren (LAW_003)']);
        });

        it('fails when a committed set is missing from the response, which would take its printings from every card', function() {
            const reprinted = record('0000000002', 'Battlefield Marine', 10, { printings: [{ set: 'SOR', number: 10 }, { set: 'SHD', number: 3 }] });
            const current = sourcesOf([wampa, reprinted], [], ['SOR', 'SHD']);
            const printings = [wampaPrinting, printing('b', '2', 'Battlefield Marine', 'SOR', 10)];

            expect(() => setsWritten(printings, current)).toThrowError(/no printing in SHD/);
            expect(setsWritten([...printings, printing('b', '2', 'Battlefield Marine', 'SHD', 3)], current)).toEqual(['SOR', 'SHD']);
        });

        it('lets a set go once --retire names every committed record in it', function() {
            const current = sourcesOf([wampa, record('0000000003', 'Rey', 14, { printings: [{ set: 'SKY', number: 14 }] })], [], ['SOR', 'SKY']);

            expect(() => setsWritten([wampaPrinting], current)).toThrowError(/no printing in SKY/);
            expect(setsWritten([wampaPrinting], current, new Set(['0000000003']))).toEqual(['SOR']);
        });

        it('leaves out, without failing, a set sets.ts lists that no committed record has a printing in', function() {
            expect(setsWritten([wampaPrinting], sourcesOf([wampa], [], ['SOR', 'SKY']))).toEqual(['SOR']);
        });

        it('lists a new set, and one left out', function() {
            expect(compareSets(['SOR', 'SKY'], ['SOR', 'IC27'])).toEqual(['IC27: new set', 'SKY: left out, as no record to commit has a printing in it']);
        });
    });

    describe('comparing', function() {
        function generated(...cards: { internalName: string; hp: number }[]) {
            return { cards, mockCardNames: [], officialCardCount: cards.length, report: { obsolete: [], notes: [] } } as unknown as IGeneratedCardData;
        }

        it('lists what changes in the card data', function() {
            const { changes, changedNames } = compareCardData(
                generated({ internalName: 'wampa', hp: 5 }, { internalName: 'gone', hp: 1 }),
                generated({ internalName: 'wampa', hp: 6 }, { internalName: 'new', hp: 1 })
            );

            expect(changes).toEqual(['wampa: hp 5 -> 6', 'new: new', 'gone: gone']);
            expect([...changedNames]).toEqual(['wampa', 'new', 'gone']);
        });

        it('lists apart a record change the card data does not show', function() {
            const before = sourcesOf([record('0000000001', 'Wampa', 9, { aspects: ['aggression', 'aggression'] }), record('0000000002', 'Battlefield Marine', 10)]);
            const after = sourcesOf([
                record('0000000001', 'Wampa', 9, { aspects: ['aggression'] }),
                record('0000000002', 'Battlefield Marine', 10, { hp: 3 }),
                record('0000000003', 'Wampa', 30),
            ]);

            expect(compareRecords(before, after, new Set(['battlefield-marine']))).toEqual([
                'wampa (0000000001): aspects ["aggression","aggression"] -> ["aggression"]',
                'wampa (0000000003): new record, with SOR_030',
            ]);
        });

        it('lists what changes in the trait names', function() {
            expect(compareTraitNames(
                { 'bounty hunter': { fr: 'Chasseur' }, jedi: { it: 'Jedi Italiano' } },
                { 'bounty hunter': { fr: 'Chasseur de Primes' }, trooper: { it: 'Soldato' } }
            )).toEqual([
                'bounty hunter: {"fr":"Chasseur"} -> {"fr":"Chasseur de Primes"}',
                'jedi: {"it":"Jedi Italiano"} -> null',
                'trooper: null -> {"it":"Soldato"}',
            ]);
        });

        it('counts the trait names file among those rewritten unchanged only if its names have not changed', function() {
            const traitNames: TraitNameTranslations = { trooper: { it: 'Soldato' } };
            const plan: IOfficialFilesPlan = { write: new Map([[traitNamesFileName, renderTraitNames(traitNames)]]), remove: [] };

            expect(findUnchangedRecordFiles(plan, sourcesOf([], [], [], traitNames), sourcesOf([], [], [], traitNames))).toEqual([traitNamesFileName]);
            expect(findUnchangedRecordFiles(plan, sourcesOf([]), sourcesOf([], [], [], traitNames))).toEqual([]);
        });

        it('finds the files rewritten although their records have not changed, which nothing else in the report explains', function() {
            const wampa = record('0000000001', 'Wampa', 9);
            const marine = record('0000000002', 'Battlefield Marine', 10);
            const plan: IOfficialFilesPlan = {
                write: new Map([wampa, { ...marine, hp: 3 }].map((written) => [officialCardPath(written), renderOfficialCard(written)])),
                remove: [],
            };

            expect(findUnchangedRecordFiles(plan, sourcesOf([wampa, marine]), sourcesOf([wampa, { ...marine, hp: 3 }]))).toEqual([officialCardPath(wampa)]);
        });
    });
});

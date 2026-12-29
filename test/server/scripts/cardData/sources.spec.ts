import fs from 'fs';
import path from 'path';
import type { IMockCard, IOfficialCard, SetCode } from '../../../../card-data/defineCard';
import { withChecksum } from '../../../../scripts/cardData/checksum';
import { loadCardDataSources } from '../../../../scripts/cardData/sources';
import { officialCardPath, traitNamesFileName } from '../../../../scripts/cardData/officialFiles';
import { mockFileText, transpilingLoader, writeCardDataFolder, writeFile } from './cardDataFolder';

describe('Loading card-data/', function() {
    const sets: SetCode[] = ['SOR', 'SHD'];
    const wampa: IOfficialCard = { id: '0000000001', title: 'Wampa', type: 'unit', cost: 4, power: 4, hp: 5, arena: 'ground', aspects: ['aggression'], traits: ['creature'], keywords: [], printings: [{ set: 'SOR', number: 9 }] };
    const marine: IOfficialCard = { id: '0000000002', title: 'Battlefield Marine', type: 'unit', cost: 2, power: 3, hp: 3, arena: 'ground', aspects: ['command', 'heroism'], traits: ['rebel', 'trooper'], keywords: [], printings: [{ set: 'SHD', number: 10 }] };
    const recruit: IMockCard = { title: 'New Recruit', type: 'unit', unique: false, cost: 1, power: 1, hp: 1, arena: 'ground', printing: { set: 'SKY', number: 2 } };
    const veteran: IMockCard = { ...recruit, title: 'Old Veteran', printing: { set: 'IC27', number: 7 } };
    const officialPath = (card: IOfficialCard) => `card-data/official/${officialCardPath(card)}`;

    function load(root: string) {
        return loadCardDataSources(root, transpilingLoader);
    }

    function problemsLoading(root: string): string {
        try {
            load(root);
        } catch (error) {
            return (error as Error).message;
        }
        throw new Error('the folder loaded without a problem');
    }

    it('loads the official records, the sets, and the mocks in set order', function() {
        const sources = load(writeCardDataFolder({ officialCards: [wampa, marine], sets, mocks: [recruit, veteran], mockReprints: [] }));

        expect(sources.officialCards).toEqual([{ path: officialPath(marine), value: marine }, { path: officialPath(wampa), value: wampa }]);
        expect(sources.sets).toEqual(sets);
        expect(sources.mocks.map((mock) => mock.path)).toEqual(['card-data/mocks/IC27/007-old-veteran.ts', 'card-data/mocks/SKY/002-new-recruit.ts']);
        expect(sources.mockReprints).toEqual([]);
    });

    it('loads the trait names, and none if there is no trait names file', function() {
        const traitNames = { trooper: { it: 'Soldato' } };

        expect(load(writeCardDataFolder({ officialCards: [wampa], sets, traitNames })).traitNames).toEqual(traitNames);
        expect(load(writeCardDataFolder({ officialCards: [wampa], sets })).traitNames).toEqual({});
    });

    it('reports a trait names file edited by hand', function() {
        const root = writeCardDataFolder({ officialCards: [wampa], sets, traitNames: { trooper: { it: 'Soldato' } } });
        const traitNamesFile = path.join(root, 'official', traitNamesFileName);
        fs.writeFileSync(traitNamesFile, fs.readFileSync(traitNamesFile, 'utf8').replace('Soldato', 'Soldati'));

        expect(problemsLoading(root)).toContain('card-data/official/traitNames.ts has been edited by hand');
    });

    it('reports a trait names file naming a trait the engine does not know', function() {
        const root = writeCardDataFolder({ officialCards: [wampa], sets });
        writeFile(root, `official/${traitNamesFileName}`, withChecksum('// header', 'import { defineTraitNames } from \'../defineCard\';\n\nexport default defineTraitNames({ \'troopers\': { it: \'Soldati\' } });\n'));

        expect(problemsLoading(root)).toContain('card-data/official/traitNames.ts has names for "troopers", which is not a trait the engine knows');
    });

    it('reports an official file edited by hand, and one without a checksum, with what to do', function() {
        const root = writeCardDataFolder({ officialCards: [wampa, marine], sets });
        const wampaFile = path.join(root, 'official', officialCardPath(wampa));
        fs.writeFileSync(wampaFile, fs.readFileSync(wampaFile, 'utf8').replace('hp: 5', 'hp: 6'));
        writeFile(root, 'official/SOR/010-handmade.ts', 'export default {};\n');

        const problems = problemsLoading(root);

        expect(problems).toContain(`${officialPath(wampa)} has been edited by hand: restore it`);
        expect(problems).toContain('card-data/official/SOR/010-handmade.ts has no checksum line');
    });

    it('accepts an official file with Windows line endings', function() {
        const root = writeCardDataFolder({ officialCards: [wampa], sets });
        const wampaFile = path.join(root, 'official', officialCardPath(wampa));
        fs.writeFileSync(wampaFile, fs.readFileSync(wampaFile, 'utf8').replace(/\n/g, '\r\n'));

        expect(load(root).officialCards.map((card) => card.value)).toEqual([wampa]);
    });

    it('reports a file that is not a .ts file, which would otherwise be skipped', function() {
        const root = writeCardDataFolder({ officialCards: [wampa], sets });
        writeFile(root, 'mocks/SKY/002-new-recruit.mts', mockFileText(recruit));
        writeFile(root, 'official/SOR/notes.txt', 'notes');

        const problems = problemsLoading(root);

        expect(problems).toContain('card-data/mocks/SKY/002-new-recruit.mts is not a .ts file');
        expect(problems).toContain('card-data/official/SOR/notes.txt is not a .ts file');
    });

    it('passes over hidden files, such as the .DS_Store macOS adds to a folder', function() {
        const root = writeCardDataFolder({ officialCards: [wampa], sets, mocks: [recruit] });
        for (const file of ['official/.DS_Store', 'official/SOR/.DS_Store', 'mocks/SKY/._002-new-recruit.ts', 'mocks/.vscode/notes.txt']) {
            writeFile(root, file, 'not card data');
        }

        const sources = load(root);

        expect(sources.officialCards.map((card) => card.value)).toEqual([wampa]);
        expect(sources.mocks.map((mock) => mock.value)).toEqual([recruit]);
    });

    it('reports a mock without a default export, which would otherwise be skipped', function() {
        const root = writeCardDataFolder({ mocks: [] });
        writeFile(root, 'mocks/SKY/002-new-recruit.ts', mockFileText(recruit).replace('export default', 'export const mock ='));

        expect(problemsLoading(root)).toContain('card-data/mocks/SKY/002-new-recruit.ts has no default export');
    });

    it('reports a file that cannot be loaded', function() {
        const root = writeCardDataFolder({ mocks: [] });
        writeFile(root, 'mocks/SKY/002-new-recruit.ts', 'import { defineMock } from \'../../somewhereElse\';\n\nexport default defineMock({});\n');

        expect(problemsLoading(root)).toContain('card-data/mocks/SKY/002-new-recruit.ts cannot be loaded');
    });

    it('reports a printing in a set the sets file does not list', function() {
        expect(problemsLoading(writeCardDataFolder({ officialCards: [wampa, marine], sets: [sets[0]] })))
            .toContain(`${officialPath(marine)} has the printing SHD_010, in a set card-data/official/sets.ts does not list`);
    });

    it('reports a missing sets file or reprints file', function() {
        const problems = problemsLoading(writeCardDataFolder({ officialCards: [wampa], sets: null, mockReprints: null }));

        expect(problems).toContain('card-data/official/sets.ts is missing');
        expect(problems).toContain('card-data/mocks/reprints.ts is missing');
    });

    it('reports two official files with the same id, and two mocks of the same card', function() {
        const problems = problemsLoading(writeCardDataFolder({
            officialCards: [wampa, { ...marine, id: wampa.id }],
            sets,
            mocks: [recruit, { ...recruit, printing: { set: 'SKY', number: 3 } }],
        }));

        expect(problems).toContain(`have the same id ${wampa.id}`);
        expect(problems).toContain('card-data/mocks/SKY/002-new-recruit.ts and card-data/mocks/SKY/003-new-recruit.ts are mocks of the same card, new-recruit');
    });

    it('reports a file whose record is not where its printing and title put it', function() {
        const root = writeCardDataFolder({ officialCards: [wampa], sets, mocks: [recruit] });
        fs.renameSync(path.join(root, 'mocks/SKY/002-new-recruit.ts'), path.join(root, 'mocks/SKY/005-new-recruit.ts'));

        expect(problemsLoading(root)).toContain('card-data/mocks/SKY/005-new-recruit.ts should be named SKY/002-new-recruit.ts');
    });
});

import fs from 'fs';
import path from 'path';
import type { IOfficialCard, SetCode } from '../../../../card-data/defineCard';
import { listFiles } from '../../../../scripts/cardData/files';
import { officialCardPath, renderOfficialCard, setsFileName, traitNamesFileName } from '../../../../scripts/cardData/officialFiles';
import { applyOfficialFiles, planOfficialFiles } from '../../../../scripts/cardData/officialFolder';
import { makeTemporaryFolder, writeFile } from './cardDataFolder';

describe('Writing card-data/official', function() {
    const sets: SetCode[] = ['SOR', 'SHD'];
    const wampa: IOfficialCard = { id: '0000000001', title: 'Wampa', type: 'unit', cost: 4, power: 4, hp: 5, arena: 'ground', aspects: ['aggression'], traits: ['creature'], keywords: [], printings: [{ set: 'SOR', number: 9 }] };
    const marine: IOfficialCard = { id: '0000000002', title: 'Battlefield Marine', type: 'unit', cost: 2, power: 3, hp: 3, arena: 'ground', aspects: ['command'], traits: ['trooper'], keywords: [], printings: [{ set: 'SHD', number: 10 }] };

    function sourcesOf(officialCards: IOfficialCard[]) {
        return { officialCards: officialCards.map((value) => ({ path: `card-data/official/${officialCardPath(value)}`, value })), sets, traitNames: { trooper: { it: 'Soldato' } } };
    }

    function written(folder: string) {
        const plan = planOfficialFiles(folder, sourcesOf([wampa, marine]));
        applyOfficialFiles(folder, plan);
        return plan;
    }

    it('writes every record, the sets and the trait names into an empty folder', function() {
        const folder = makeTemporaryFolder();

        const plan = written(folder);

        expect([...plan.write.keys()].sort()).toEqual([officialCardPath(marine), officialCardPath(wampa), setsFileName, traitNamesFileName]);
        expect(listFiles(folder)).toEqual([officialCardPath(marine), officialCardPath(wampa), setsFileName, traitNamesFileName]);
    });

    it('then changes nothing, even with Windows line endings in a file', function() {
        const folder = makeTemporaryFolder();
        written(folder);
        const wampaFile = path.join(folder, officialCardPath(wampa));
        fs.writeFileSync(wampaFile, fs.readFileSync(wampaFile, 'utf8').replace(/\n/g, '\r\n'));

        const plan = planOfficialFiles(folder, sourcesOf([wampa, marine]));

        expect(plan.write.size).toBe(0);
        expect(plan.remove).toEqual([]);
    });

    it('rewrites a changed record, moves a renamed one, and removes a file no record has and the folder it leaves empty', function() {
        const folder = makeTemporaryFolder();
        written(folder);
        writeFile(folder, 'TWI/001-stray.ts', 'export default 1;\n');
        const renamed = { ...marine, title: 'Battlefield Marines' };
        const changed = { ...wampa, hp: 6 };

        const plan = planOfficialFiles(folder, sourcesOf([changed, renamed]));
        applyOfficialFiles(folder, plan);

        expect([...plan.write.keys()].sort()).toEqual([officialCardPath(renamed), officialCardPath(changed)]);
        expect(plan.remove.sort()).toEqual([officialCardPath(marine), 'TWI/001-stray.ts']);
        expect(listFiles(folder)).toEqual([officialCardPath(renamed), officialCardPath(changed), setsFileName, traitNamesFileName]);
        expect(fs.existsSync(path.join(folder, 'TWI'))).toBeFalse();
        expect(fs.readFileSync(path.join(folder, officialCardPath(changed)), 'utf8')).toBe(renderOfficialCard(changed));
    });

    it('fails, writing nothing, when two records would go in the same file', function() {
        const folder = makeTemporaryFolder();
        const rekeyed = { ...wampa, id: '0000000099' };

        expect(() => planOfficialFiles(folder, sourcesOf([wampa, rekeyed]))).toThrowError(new RegExp(`card-data/official/${officialCardPath(wampa)}: 0000000001, 0000000099`));
        expect(listFiles(folder)).toEqual([]);
    });
});

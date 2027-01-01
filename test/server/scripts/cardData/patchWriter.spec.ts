import fs from 'fs';
import os from 'os';
import path from 'path';
import { aspectPatch } from '../../../../card-data/patches/duplicateAspects';
import type { CardDataPatchesModule } from '../../../../scripts/cardData/generate';
import { patchesOf } from '../../../../scripts/cardData/generate';
import { renderPatchAdditions } from '../../../../scripts/cardData/patchWriter';
import type { IPatchAdditions } from '../../../../scripts/cardData/reconcile';
import { emptyPatchAdditions } from '../../../../scripts/cardData/reconcile';
import { Aspect } from '../../../../server/game/core/Constants';
import { findRepositoryFolder, transpilingLoader } from './cardDataFolder';

/** Patch files laid out as card-data/patches lays them out, much shortened. */
const patchFiles: Record<string, string> = {
    'cardCorrections.ts': [
        'export const cardCorrections: CardPatches = {',
        '    // Keywords',
        '    \'a-card\': {',
        '        reason: \'a reason\',',
        '        fields: { keywords: [] },',
        '    },',
        '',
        '    // Other fields',
        '    \'m-card\': {',
        '        reason: \'a reason\',',
        '        fields: { unique: true },',
        '    },',
        '};',
        '',
    ].join('\n'),
    'duplicateAspects.ts': [
        'export const duplicateAspects: CardPatches = {',
        '    \'a-card\': aspectPatch([Aspect.Command, Aspect.Command]),',
        '    \'c-card\': aspectPatch([Aspect.Cunning, Aspect.Cunning]),',
        '};',
        '',
    ].join('\n'),
    'upgradeStats.ts': [
        'export const upgradeStats: Record<string, UpgradeStats> = {',
        '    // Upgrades',
        '    \'a-upgrade\': [1, 1],',
        '    \'c-upgrade\': [2, 2],',
        '    // Leaders (Piloting)',
        '    \'b-leader\': [3, 3],',
        '    // Units',
        '    \'a-unit\': [4, 4],',
        '};',
        '',
    ].join('\n'),
    'nameCorrections.ts': [
        'export const nameCorrections: Record<string, INameCorrection> = {',
        '    \'c3p0#die-jedi-dogs\': { reason: \'spelled with a zero\', title: \'C-3PO\' },',
        '};',
        '',
    ].join('\n'),
    'specialLeaders.ts': [
        'export const specialLeaders: CardPatches = {',
        '    \'b-leader\': {',
        '        reason: \'flips\',',
        '        fields: { backSideTitle: \'B\' },',
        '    },',
        '',
        '    // Leaders whose deployed side is on another card',
        '    \'a-leader\': {',
        '        reason: \'deployed side elsewhere\',',
        '        fields: { cost: 6 },',
        '    },',
        '};',
        '',
    ].join('\n'),
};

describe('Writing the patches reconciling keeps', function() {
    let folder: string;

    beforeEach(function() {
        folder = fs.mkdtempSync(path.join(os.tmpdir(), 'patch-writer-'));
        for (const [file, text] of Object.entries(patchFiles)) {
            fs.writeFileSync(path.join(folder, file), text);
        }
    });

    afterEach(function() {
        fs.rmSync(folder, { recursive: true, force: true });
    });

    function render(additions: Partial<IPatchAdditions>, types: Record<string, string> = {}) {
        const files = renderPatchAdditions(folder, { ...emptyPatchAdditions(), ...additions }, (name) => [types[name] ?? 'unit']);
        return (file: string) => files.get(path.join(folder, file));
    }

    it('puts upgrade stats in the section for the card\'s type, in alphabetical order', function() {
        const fileText = render(
            { upgradeStats: { 'b-upgrade': [0, 1], 'z-upgrade': [1, 0], 'a-leader': [2, 2], 'b-unit': [3, 3] } },
            { 'b-upgrade': 'upgrade', 'z-upgrade': 'upgrade', 'a-leader': 'leader' }
        );

        expect(fileText('upgradeStats.ts')).toBe([
            'export const upgradeStats: Record<string, UpgradeStats> = {',
            '    // Upgrades',
            '    \'a-upgrade\': [1, 1],',
            '    \'b-upgrade\': [0, 1],',
            '    \'c-upgrade\': [2, 2],',
            '    \'z-upgrade\': [1, 0],',
            '    // Leaders (Piloting)',
            '    \'a-leader\': [2, 2],',
            '    \'b-leader\': [3, 3],',
            '    // Units',
            '    \'a-unit\': [4, 4],',
            '    \'b-unit\': [3, 3],',
            '};',
            '',
        ].join('\n'));
        expect(fileText('cardCorrections.ts')).toBeUndefined();
    });

    it('puts a doubled aspect in alphabetical order', function() {
        const fileText = render({ duplicateAspects: { 'b-card': aspectPatch([Aspect.Vigilance, Aspect.Vigilance]) } });

        expect(fileText('duplicateAspects.ts')).toContain([
            '    \'a-card\': aspectPatch([Aspect.Command, Aspect.Command]),',
            '    \'b-card\': aspectPatch([Aspect.Vigilance, Aspect.Vigilance]),',
            '    \'c-card\': aspectPatch([Aspect.Cunning, Aspect.Cunning]),',
        ].join('\n'));
    });

    it('adds a field patch last, its names as the engine\'s enums and its text quoted', function() {
        const fileText = render({
            cardCorrections: {
                'osha#reluctant-detective': { reason: 'FFG\'s data lacks the Force trait', fields: { traits: ['bounty hunter', 'force'] } },
                raider: { reason: 'misprint', fields: { keywords: ['raid'], text: 'Raid 2\nOn Attack: Draw a card.' } },
            },
        });

        expect(fileText('cardCorrections.ts')).toContain([
            '        fields: { unique: true },',
            '    },',
            '    \'osha#reluctant-detective\': {',
            '        reason: \'FFG\\\'s data lacks the Force trait\',',
            '        fields: { traits: [Trait.BountyHunter, Trait.Force] },',
            '    },',
            '    \'raider\': {',
            '        reason: \'misprint\',',
            '        fields: {',
            '            keywords: [KeywordName.Raid],',
            '            text: \'Raid 2\\nOn Attack: Draw a card.\',',
            '        },',
            '    },',
            '};',
        ].join('\n'));
    });

    it('adds a name correction last', function() {
        const fileText = render({ nameCorrections: { 'pointless-to-resist': { reason: 'misspelled', title: 'Resistance Is Pointless' } } });

        expect(fileText('nameCorrections.ts')).toContain([
            '    \'c3p0#die-jedi-dogs\': { reason: \'spelled with a zero\', title: \'C-3PO\' },',
            '    \'pointless-to-resist\': { reason: \'misspelled\', title: \'Resistance Is Pointless\' },',
            '};',
        ].join('\n'));
    });

    it('puts a leader\'s other side among the leaders before the first comment', function() {
        const fileText = render({ specialLeaders: { 'c-leader': { reason: 'its other side is C', fields: { backSideTitle: 'C', backSideTraits: ['sith'] } } } });

        expect(fileText('specialLeaders.ts')).toContain([
            '        fields: { backSideTitle: \'B\' },',
            '    },',
            '    \'c-leader\': {',
            '        reason: \'its other side is C\',',
            '        fields: {',
            '            backSideTitle: \'C\',',
            '            backSideTraits: [Trait.Sith],',
            '        },',
            '    },',
            '',
            '    // Leaders whose deployed side is on another card',
        ].join('\n'));
    });

    it('adds a comma after a last entry without one, and opens an object written on one line', function() {
        fs.writeFileSync(path.join(folder, 'nameCorrections.ts'), 'export const nameCorrections: Record<string, INameCorrection> = {\n    \'a\': { reason: \'r\', title: \'A\' }\n};\n');
        fs.writeFileSync(path.join(folder, 'cardCorrections.ts'), 'export const cardCorrections: CardPatches = {};\n');

        const fileText = render({
            nameCorrections: { b: { reason: 'r', title: 'B' } },
            cardCorrections: { 'b-card': { reason: 'r', fields: { cost: 1 } } },
        });

        expect(fileText('nameCorrections.ts')).toBe([
            'export const nameCorrections: Record<string, INameCorrection> = {',
            '    \'a\': { reason: \'r\', title: \'A\' },',
            '    \'b\': { reason: \'r\', title: \'B\' },',
            '};',
            '',
        ].join('\n'));
        expect(fileText('cardCorrections.ts')).toBe([
            'export const cardCorrections: CardPatches = {',
            '    \'b-card\': {',
            '        reason: \'r\',',
            '        fields: { cost: 1 },',
            '    },',
            '};',
            '',
        ].join('\n'));
    });

    it('fails, so nothing is written, for a card the file already has, a section it lacks, or a file it would break', function() {
        expect(() => render({ duplicateAspects: { 'a-card': aspectPatch([Aspect.Command, Aspect.Command]) } }))
            .toThrowError(/already has a-card/);

        fs.writeFileSync(path.join(folder, 'upgradeStats.ts'), 'export const upgradeStats: Record<string, UpgradeStats> = {\n    \'a-upgrade\': [1, 1],\n};\n');
        expect(() => render({ upgradeStats: { 'b-unit': [1, 1] } })).toThrowError(/no entry in section "\/\/ Units"/);

        // entries on the line of the closing brace leave no line to put the new one on
        fs.writeFileSync(path.join(folder, 'nameCorrections.ts'), 'export const nameCorrections: Record<string, INameCorrection> = { \'a\': { reason: \'r\', title: \'A\' } };\n');
        expect(() => render({ nameCorrections: { b: { reason: 'r', title: 'B' } } })).toThrowError(/nameCorrections\.ts would not be well formed with b added/);
    });

    it('writes patches that load back as the patches kept, into the real files', function() {
        const realFolder = findRepositoryFolder('card-data/patches');
        for (const file of fs.readdirSync(realFolder)) {
            fs.copyFileSync(path.join(realFolder, file), path.join(folder, file));
        }
        const additions: IPatchAdditions = {
            cardCorrections: {
                'zz-card': { reason: 'FFG\'s card is wrong', fields: { traits: ['bounty hunter', 'force'], keywords: ['raid'], text: 'Raid 2\nOn Attack: Draw.', arena: 'space', unique: true, cost: 3 } },
            },
            duplicateAspects: { 'zz-card': aspectPatch([Aspect.Vigilance, Aspect.Vigilance]) },
            specialLeaders: { 'zz-leader': { reason: 'its other side is Z', fields: { backSideTitle: 'Z', backSideAspects: ['villainy'], backSideTraits: ['sith'] } } },
            upgradeStats: { 'zz-upgrade': [2, -1], 'zz-pilot': [1, 0] },
            nameCorrections: { 'zz-misspelled': { reason: 'misspelled', title: 'Zz\'s Card' } },
        };

        const types: Record<string, string> = { 'zz-upgrade': 'upgrade', 'zz-pilot': 'unit' };
        for (const [file, text] of renderPatchAdditions(folder, additions, (name) => [types[name]])) {
            fs.writeFileSync(file, text);
        }
        const loaded = patchesOf(transpilingLoader(path.join(folder, 'index.ts')) as unknown as CardDataPatchesModule);

        expect(loaded.fieldPatchSources.cardCorrections['zz-card']).toEqual(additions.cardCorrections['zz-card']);
        expect(loaded.fieldPatchSources.duplicateAspects['zz-card']).toEqual(additions.duplicateAspects['zz-card']);
        expect(loaded.fieldPatchSources.specialLeaders['zz-leader']).toEqual(additions.specialLeaders['zz-leader']);
        expect(loaded.upgradeStats['zz-upgrade']).toEqual([2, -1]);
        expect(loaded.upgradeStats['zz-pilot']).toEqual([1, 0]);
        expect(loaded.nameCorrections['zz-misspelled']).toEqual(additions.nameCorrections['zz-misspelled']);
    });
});

import fs from 'fs';
import os from 'os';
import path from 'path';
import { renderPatchAdditions } from '../../../../scripts/cardData/patchWriter';
import type { IPatchAdditions } from '../../../../scripts/cardData/reconcile';
import { doubledAspectReason, emptyPatchAdditions } from '../../../../scripts/cardData/reconcile';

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
        const files = renderPatchAdditions(folder, { ...emptyPatchAdditions(), ...additions }, (name) => types[name] ?? 'unit');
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
        const fileText = render({ duplicateAspects: { 'b-card': { reason: doubledAspectReason, fields: { aspects: ['vigilance', 'vigilance'] } } } });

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

    it('fails, so nothing is written, for a card the file already has or a section it lacks', function() {
        expect(() => render({ duplicateAspects: { 'a-card': { reason: doubledAspectReason, fields: { aspects: ['command', 'command'] } } } }))
            .toThrowError(/already has a-card/);

        fs.writeFileSync(path.join(folder, 'upgradeStats.ts'), 'export const upgradeStats: Record<string, UpgradeStats> = {\n    \'a-upgrade\': [1, 1],\n};\n');
        expect(() => render({ upgradeStats: { 'b-unit': [1, 1] } })).toThrowError(/no section "\/\/ Units"/);
    });
});

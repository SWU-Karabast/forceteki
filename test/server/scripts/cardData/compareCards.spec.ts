import type { IMockCard } from '../../../../card-data/defineCard';
import type { CardDataFile } from '../../../../scripts/cardData/cardDataFile';
import { findCardOfMock, findPlayDifferences, findTextChanges, PlayField } from '../../../../scripts/cardData/compareCards';
import { buildMockCard } from '../../../../scripts/cardData/mocks';

const osha: IMockCard = {
    title: 'Osha',
    subtitle: 'Reluctant Detective',
    type: 'unit',
    unique: true,
    cost: 4,
    power: 4,
    hp: 3,
    arena: 'ground',
    aspects: ['heroism'],
    traits: ['force'],
    keywords: ['ambush'],
    text: 'Ambush\nWhen Attack or Defense Ends: You may purge a card from a discard pile. (A purged card is removed from the game.)',
    printing: { set: 'SKY', number: 257 },
};

/** The official card a mock becomes: its card data, with FFG's id and any values FFG has otherwise. */
function officialOf(mock: IMockCard, fields: Partial<CardDataFile> = {}): CardDataFile {
    return { ...buildMockCard(mock), id: '1234567890', ...fields };
}

describe('Comparing a mock with its official card', function() {
    it('finds no difference when they agree', function() {
        expect(findPlayDifferences(buildMockCard(osha), officialOf(osha))).toEqual([]);
    });

    it('shows each value that affects play as the mock and FFG have it', function() {
        const official = officialOf(osha, { hp: 4, traits: [], cost: 5 });

        expect(findPlayDifferences(buildMockCard(osha), official)).toEqual([
            { field: PlayField.Cost, mock: '4', official: '5' },
            { field: PlayField.Hp, mock: '3', official: '4' },
            { field: PlayField.Traits, mock: 'force', official: 'none' },
        ]);
    });

    it('ignores the order of aspects and traits, but not a doubled aspect', function() {
        const mock: IMockCard = { ...osha, aspects: ['villainy', 'command'], traits: ['force', 'jedi'] };

        expect(findPlayDifferences(buildMockCard(mock), officialOf(mock, { aspects: ['command', 'villainy'], traits: ['jedi', 'force'] }))).toEqual([]);
        expect(findPlayDifferences(buildMockCard({ ...mock, aspects: ['command', 'command'] }), officialOf(mock, { aspects: ['command'] })))
            .toEqual([{ field: PlayField.Aspects, mock: 'command, command', official: 'command' }]);
    });

    it('compares names as internal names, so capitalization and punctuation in the title do not count', function() {
        const official = officialOf(osha, { title: 'OSHA', internalName: 'osha#reluctant-detective' });
        const renamed = officialOf(osha, { internalName: 'osha#eager-detective' });

        expect(findPlayDifferences(buildMockCard(osha), official)).toEqual([]);
        expect(findPlayDifferences(buildMockCard(osha), renamed))
            .toEqual([{ field: PlayField.Name, mock: 'osha#reluctant-detective', official: 'osha#eager-detective' }]);
    });

    it('reads keywords from the text as the engine does: their values, and only those that start a line', function() {
        const mock: IMockCard = { ...osha, keywords: ['raid 2'], text: 'Raid 2' };
        const raid3 = officialOf(mock, { keywords: ['raid'], text: 'Raid 3 (This unit gets +3/+0 while attacking.)' });
        const notPrinted = officialOf(mock, { keywords: ['raid'], text: 'While you control another unit, this unit gains Raid 2.' });
        const notListed = officialOf(mock, { keywords: [], text: 'Raid 2' });

        expect(findPlayDifferences(buildMockCard(mock), raid3)).toEqual([{ field: PlayField.Keywords, mock: 'raid 2', official: 'raid 3' }]);
        expect(findPlayDifferences(buildMockCard(mock), notPrinted)).toEqual([{ field: PlayField.Keywords, mock: 'raid 2', official: 'none' }]);
        expect(findPlayDifferences(buildMockCard(mock), notListed)).toEqual([{ field: PlayField.Keywords, mock: 'raid 2', official: 'none' }]);
    });

    it('reads a keyword\'s cost, and a leader\'s keywords from both of its sides', function() {
        const smuggler: IMockCard = { ...osha, keywords: ['smuggle'], text: 'Smuggle [3 resources, Cunning Heroism]' };
        const leader: IMockCard = {
            title: 'General', type: 'leader', unique: true, cost: 6, power: 4, hp: 6, arena: 'ground',
            keywords: ['overwhelm', 'sentinel'], text: 'Sentinel', deployBox: 'Overwhelm', printing: { set: 'SKY', number: 1 },
        };

        expect(findPlayDifferences(buildMockCard(smuggler), officialOf(smuggler, { text: 'Smuggle [4 resources, Cunning Heroism]' })))
            .toEqual([{ field: PlayField.Keywords, mock: 'smuggle [3 resources, cunning heroism]', official: 'smuggle [4 resources, cunning heroism]' }]);
        expect(findPlayDifferences(buildMockCard(leader), officialOf(leader, { deployBox: 'When Deployed: Draw a card.' })))
            .toEqual([{ field: PlayField.Keywords, mock: 'overwhelm, sentinel', official: 'sentinel' }]);
    });

    it('compares an upgrade\'s power and HP as its upgrade stats, which generation gives it as both', function() {
        const blade: IMockCard = { title: 'Blade', type: 'upgrade', unique: false, cost: 2, upgradePower: 2, upgradeHp: 0, printing: { set: 'SKY', number: 50 } };
        const patched = officialOf(blade, { power: 2, hp: 0 });

        expect(findPlayDifferences(buildMockCard(blade), patched)).toEqual([]);
        expect(findPlayDifferences(buildMockCard(blade), officialOf(blade, { power: 3, hp: 0, upgradePower: 3 })))
            .toEqual([{ field: PlayField.UpgradePower, mock: '2', official: '3' }]);
    });

    it('reads Piloting from the Piloting text a mock gives, as the engine reads it', function() {
        const pilot: IMockCard = { ...osha, keywords: ['piloting'], text: 'Piloting', pilotText: 'Piloting [2 resources Vigilance]', upgradePower: 1, upgradeHp: 1 };

        expect(findPlayDifferences(buildMockCard(pilot), officialOf(pilot, { text: 'When Played: Draw a card.' }))).toEqual([]);
        expect(findPlayDifferences(buildMockCard(pilot), officialOf(pilot, { pilotText: 'Piloting [3 resources Vigilance]' })))
            .toEqual([{ field: PlayField.Keywords, mock: 'piloting [2 resources, vigilance]', official: 'piloting [3 resources, vigilance]' }]);
    });

    it('lists the text the mock gives that is worded otherwise, ignoring reminder text, punctuation and capitalization', function() {
        const sameWords = officialOf(osha, { text: 'Ambush\nWhen attack or defense ends: you may purge a card from a discard pile' });
        const otherWords = officialOf(osha, { text: 'Ambush\nWhen Attack Ends: You may purge a card from a discard pile.' });

        expect(findTextChanges(osha, sameWords)).toEqual([]);
        expect(findTextChanges(osha, otherWords)).toEqual(['text']);
        expect(findTextChanges({ ...osha, text: undefined }, otherWords)).toEqual([]);
    });

    it('finds the official card by the mock\'s name, or else by its printing', function() {
        const byName = officialOf(osha, { setCodes: [{ set: 'SKY', number: 300 }] });
        const byPrinting = officialOf(osha, { internalName: 'osha#eager-detective', setCodes: [{ set: 'SKY', number: 257 }] });

        expect(findCardOfMock(buildMockCard(osha), [byPrinting, byName])).toEqual({ card: byName, byName: true });
        expect(findCardOfMock(buildMockCard(osha), [byPrinting])).toEqual({ card: byPrinting, byName: false });
        expect(findCardOfMock(buildMockCard(osha), [officialOf(osha, { internalName: 'wampa', setCodes: [{ set: 'SOR', number: 1 }] })])).toBeNull();
    });
});

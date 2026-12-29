import type { IMockCard, IOfficialCard, SetCode } from '../../../../card-data/defineCard';
import type { CardDataFile } from '../../../../scripts/cardData/cardDataFile';
import type { ICardDataPatches, ICardDataSources } from '../../../../scripts/cardData/generate';
import { generateCardData, renderCardData } from '../../../../scripts/cardData/generate';

const sets: SetCode[] = ['SOR', 'SHD'];

function unit(id: string, title: string, fields: Partial<IOfficialCard> = {}): IOfficialCard {
    return { id, title, type: 'unit', cost: 2, power: 2, hp: 2, arena: 'ground', aspects: ['command'], traits: ['trooper'], keywords: [], printings: [{ set: 'SOR', number: Number(id) }], ...fields };
}

function sourcesOf(officialCards: IOfficialCard[], extra: Partial<ICardDataSources> = {}): ICardDataSources {
    return {
        officialCards: officialCards.map((value) => ({ path: `card-data/official/${value.id}.ts`, value })),
        sets,
        traitNames: {},
        mocks: [],
        mockReprints: [],
        ...extra,
    };
}

function patchesOf(extra: Partial<ICardDataPatches> = {}): ICardDataPatches {
    return {
        fieldPatchSources: {}, nameCorrections: {}, tokens: [], uniqueSymbol: {}, upgradeStats: {}, tokenTitleTranslations: {}, traitTranslationCorrections: {},
        ...extra,
    };
}

function cardNamed(cards: CardDataFile[], internalName: string) {
    return cards.find((card) => card.internalName === internalName);
}

describe('Card data generation', function() {
    it('makes one card of the records that share a name, with the earliest record\'s id and every printing', function() {
        const original = unit('0000000010', 'Battlefield Marine');
        const reprint = unit('0000000020', 'Battlefield Marine', { printings: [{ set: 'SHD', number: 7 }, { set: 'SOR', number: 90 }] });

        const { cards } = generateCardData(sourcesOf([reprint, original]), patchesOf());
        const card = cardNamed(cards, 'battlefield-marine');

        expect(cards.length).toBe(1);
        expect(card.id).toBe('0000000010');
        expect(card.setCodes).toEqual([{ set: 'SOR', number: 10 }, { set: 'SOR', number: 90 }, { set: 'SHD', number: 7 }]);
        expect(card.setId).toEqual({ set: 'SHD', number: 7 });
    });

    it('fails when records of the same card disagree on a game-relevant field', function() {
        const original = unit('0000000010', 'Battlefield Marine');
        const reprint = unit('0000000020', 'Battlefield Marine', { hp: 3, printings: [{ set: 'SHD', number: 7 }] });

        expect(() => generateCardData(sourcesOf([original, reprint]), patchesOf())).toThrowError(/battlefield-marine \(SOR_010 vs SHD_007\): hp 2 vs 3/);
    });

    it('applies a field patch, and reports it once the official data has the patched value', function() {
        const fieldPatchSources = { cardCorrections: { 'battlefield-marine': { reason: 'test', fields: { hp: 3 } } } };

        const patched = generateCardData(sourcesOf([unit('0000000010', 'Battlefield Marine')]), patchesOf({ fieldPatchSources }));
        const alreadyRight = generateCardData(sourcesOf([unit('0000000010', 'Battlefield Marine', { hp: 3 })]), patchesOf({ fieldPatchSources }));

        expect(cardNamed(patched.cards, 'battlefield-marine').hp).toBe(3);
        expect(patched.report.obsolete).toEqual([]);
        expect(alreadyRight.report.obsolete).toEqual(['cardCorrections: battlefield-marine (the official data now has hp right)']);
    });

    it('fails for a patch whose card the official data does not have', function() {
        const fieldPatchSources = { cardCorrections: { 'no-such-card': { reason: 'test', fields: { hp: 3 } } } };

        expect(() => generateCardData(sourcesOf([unit('0000000010', 'Battlefield Marine')]), patchesOf({ fieldPatchSources }))).toThrowError(/cardCorrections: no-such-card/);
    });

    it('applies a name correction to the title and internal name, and reports it once no card has the misspelled name', function() {
        const nameCorrections = { 'battlefeld-marine': { reason: 'misspelled', title: 'Battlefield Marine' } };

        const misspelled = generateCardData(sourcesOf([unit('0000000010', 'Battlefeld Marine')]), patchesOf({ nameCorrections }));
        const corrected = generateCardData(sourcesOf([unit('0000000010', 'Battlefield Marine')]), patchesOf({ nameCorrections }));

        expect(cardNamed(misspelled.cards, 'battlefield-marine')?.title).toBe('Battlefield Marine');
        expect(misspelled.report.obsolete).toEqual([]);
        expect(corrected.report.obsolete).toEqual(['nameCorrections: battlefeld-marine (no card has that name any more: check the official title)']);
    });

    it('replaces the Cunning icon standing for the unique symbol, and reports the entry once the text has none', function() {
        const uniqueSymbol = { 'battlefield-marine': ['text' as const] };
        const withIcon = unit('0000000010', 'Battlefield Marine', { text: 'Give a Shield token to a non-Cunning unit.' });

        const patched = generateCardData(sourcesOf([withIcon]), patchesOf({ uniqueSymbol }));
        const alreadyRight = generateCardData(sourcesOf([unit('0000000010', 'Battlefield Marine', { text: 'Give a Shield token to a non-unique unit.' })]), patchesOf({ uniqueSymbol }));

        expect(cardNamed(patched.cards, 'battlefield-marine').text).toBe('Give a Shield token to a non-unique unit.');
        expect(patched.report.obsolete).toEqual([]);
        expect(alreadyRight.report.obsolete).toEqual(['uniqueSymbol: battlefield-marine, field(s) text (no "Cunning" in the official text any more)']);
    });

    it('fails for a unique symbol entry whose text has Cunning more than once, since the symbol cannot be told apart', function() {
        const twice = unit('0000000010', 'Battlefield Marine', { text: 'A Cunning unit and a Cunning unit.' });

        expect(() => generateCardData(sourcesOf([twice]), patchesOf({ uniqueSymbol: { 'battlefield-marine': ['text'] } }))).toThrowError(/more than once/);
    });

    it('puts the mocks first, with an id made from the internal name', function() {
        const mock: IMockCard = { title: 'New Recruit', type: 'unit', unique: false, cost: 1, power: 1, hp: 1, arena: 'ground', printing: { set: 'SKY', number: 10 } };
        const sources = sourcesOf([unit('0000000010', 'Battlefield Marine'), unit('0000000011', 'Fleet Lieutenant')], {
            mocks: [{ path: 'card-data/mocks/SKY/010-new-recruit.ts', value: mock }],
        });

        const { cards, mockCardNames } = generateCardData(sources, patchesOf());

        expect(mockCardNames).toEqual(['new-recruit']);
        expect(cards.map((card) => card.internalName)).toEqual(['new-recruit', 'battlefield-marine', 'fleet-lieutenant']);
        expect(cardNamed(cards, 'new-recruit').id).toBe('new-recruit-id');
    });

    it('fails for a mock that is an official card, by name or by printing, showing how they differ', function() {
        const sameName: IMockCard = { title: 'Battlefield Marine', type: 'unit', unique: false, cost: 2, power: 3, hp: 2, arena: 'ground', aspects: ['command'], traits: ['trooper'], printing: { set: 'SKY', number: 1 } };
        const samePrinting: IMockCard = { title: 'Fleet Lieutenent', type: 'unit', unique: false, cost: 2, power: 2, hp: 2, arena: 'ground', aspects: ['command'], traits: ['trooper'], printing: { set: 'SOR', number: 11 } };
        const sources = sourcesOf([unit('0000000010', 'Battlefield Marine'), unit('0000000011', 'Fleet Lieutenant')], {
            mocks: [
                { path: 'card-data/mocks/SKY/001-battlefield-marine.ts', value: sameName },
                { path: 'card-data/mocks/SOR/011-fleet-lieutenent.ts', value: samePrinting },
            ],
        });

        expect(() => generateCardData(sources, patchesOf())).toThrowError(new RegExp([
            'card-data/mocks/SKY/001-battlefield-marine.ts is the official card battlefield-marine \\(power 3 \\(mock\\) vs 2 \\(official\\)\\)',
            '\\s+card-data/mocks/SOR/011-fleet-lieutenent.ts has the printing SOR_011 of the official card fleet-lieutenant',
        ].join('')));
    });

    it('puts every list in alphabetical order, whatever order a patch or a mock gives', function() {
        const fieldPatchSources = { cardCorrections: { 'battlefield-marine': { reason: 'test', fields: { traits: ['trooper', 'rebel'] } } } };
        const mock: IMockCard = { title: 'New Recruit', type: 'unit', unique: false, cost: 1, power: 1, hp: 1, arena: 'ground', aspects: ['villainy', 'command'], printing: { set: 'SKY', number: 1 } };
        const sources = sourcesOf([unit('0000000010', 'Battlefield Marine')], { mocks: [{ path: 'card-data/mocks/SKY/001-new-recruit.ts', value: mock }] });

        const { cards } = generateCardData(sources, patchesOf({ fieldPatchSources }));

        expect(cardNamed(cards, 'battlefield-marine').traits).toEqual(['rebel', 'trooper']);
        expect(cardNamed(cards, 'new-recruit').aspects).toEqual(['command', 'villainy']);
        expect(mock.aspects).toEqual(['villainy', 'command']);
    });

    it('orders the printings by release, as SwuSetId lists the sets, the newest last', function() {
        const card = unit('0000000010', 'Battlefield Marine', { printings: [{ set: 'SOR', number: 10 }, { set: 'ASH', number: 3 }, { set: 'TS26', number: 8 }] });

        const generated = cardNamed(generateCardData(sourcesOf([card], { sets: ['SOR', 'TS26', 'ASH'] }), patchesOf()).cards, 'battlefield-marine');

        expect(generated.setCodes.map((setCode) => setCode.set)).toEqual(['SOR', 'TS26', 'ASH']);
        expect(generated.setId).toEqual({ set: 'ASH', number: 3 });
    });

    it('adds a mock reprint to its card, which makes it the newest printing', function() {
        const sources = sourcesOf([unit('0000000010', 'Battlefield Marine')], {
            mockReprints: [{ internalName: 'battlefield-marine', printing: { set: 'SKY', number: 300 } }],
        });

        const card = cardNamed(generateCardData(sources, patchesOf()).cards, 'battlefield-marine');

        expect(card.setCodes).toEqual([{ set: 'SOR', number: 10 }, { set: 'SKY', number: 300 }]);
        expect(card.setId).toEqual({ set: 'SKY', number: 300 });
    });

    it('fails for a mock reprint of a card that does not exist', function() {
        const sources = sourcesOf([unit('0000000010', 'Battlefield Marine')], {
            mockReprints: [{ internalName: 'no-such-card', printing: { set: 'SKY', number: 300 } }],
        });

        expect(() => generateCardData(sources, patchesOf())).toThrowError(/no card is named no-such-card/);
    });

    it('fails for a card without the fields its type needs', function() {
        const withoutArena = unit('0000000010', 'Battlefield Marine', { arena: undefined });

        expect(() => generateCardData(sourcesOf([withoutArena]), patchesOf())).toThrowError(/battlefield-marine has no arena/);
    });

    it('fails for an upgrade without upgrade stats, until upgradeStats has it', function() {
        const upgrade: IOfficialCard = { id: '0000000012', title: 'Academy Training', type: 'upgrade', cost: 2, power: 0, hp: 0, aspects: [], traits: ['learned'], keywords: [], printings: [{ set: 'SOR', number: 12 }] };

        expect(() => generateCardData(sourcesOf([upgrade]), patchesOf())).toThrowError(/academy-training has no upgrade power\/HP/);

        const card = cardNamed(generateCardData(sourcesOf([upgrade]), patchesOf({ upgradeStats: { 'academy-training': [2, 2] } })).cards, 'academy-training');
        expect([card.upgradePower, card.upgradeHp, card.power, card.hp]).toEqual([2, 2, 2, 2]);
    });

    it('reports upgrade stats once the official data has them, and not while it gives the upgrade 0/0', function() {
        const upgrade = (power: number, hp: number): IOfficialCard => ({ id: '0000000012', title: 'Academy Training', type: 'upgrade', cost: 2, power, hp, aspects: [], traits: ['learned'], keywords: [], printings: [{ set: 'SOR', number: 12 }] });
        const upgradeStats = { 'academy-training': [2, 2] as [number, number] };

        expect(generateCardData(sourcesOf([upgrade(0, 0)]), patchesOf({ upgradeStats })).report.obsolete).toEqual([]);
        expect(generateCardData(sourcesOf([upgrade(2, 2)]), patchesOf({ upgradeStats })).report.obsolete).toEqual(['upgradeStats: academy-training (the official data now has 2/2)']);
    });

    it('adds the tokens, whose definitions win over an official card of the same name, with a note', function() {
        const token = { title: 'Shield', subtitle: '', cost: 0, hp: 0, power: 0, text: '', deployBox: null, epicAction: '', unique: false, rules: null, upgradePower: 0, upgradeHp: 0, id: '8752877738', aspects: [], traits: [], keywords: [], types: ['token', 'upgrade'], setId: { set: 'SOR' }, internalName: 'shield' };
        const officialShield = unit('0000000013', 'Shield');

        const { cards, report } = generateCardData(sourcesOf([unit('0000000010', 'Battlefield Marine'), officialShield]), patchesOf({ tokens: [token] }));

        expect(cards.map((card) => card.internalName)).toEqual(['battlefield-marine', 'shield']);
        expect(cardNamed(cards, 'shield').id).toBe('8752877738');
        expect(report.notes).toEqual(['tokens: the official data now has shield; check its data against the definition in card-data/patches/tokens.ts']);
    });

    it('lists the cards in the index files in the order mocks, official cards, tokens', function() {
        const token = { title: 'Shield', subtitle: '', cost: 0, hp: 0, power: 0, text: '', deployBox: null, epicAction: '', unique: false, rules: null, upgradePower: 0, upgradeHp: 0, id: '8752877738', aspects: [], traits: [], keywords: [], types: ['token', 'upgrade'], setId: { set: 'SOR' }, internalName: 'shield' };
        const mock: IMockCard = { title: 'New Recruit', type: 'unit', unique: false, cost: 1, power: 1, hp: 1, arena: 'ground', printing: { set: 'SKY', number: 1 } };
        const sources = sourcesOf([unit('0000000010', 'Battlefield Marine')], { mocks: [{ path: 'card-data/mocks/SKY/001-new-recruit.ts', value: mock }] });

        const files = renderCardData(generateCardData(sources, patchesOf({ tokens: [token] })));
        const cardMap = JSON.parse(files.get('_cardMap.json'));

        expect(cardMap.map((entry) => entry.internalName)).toEqual(['new-recruit', 'battlefield-marine', 'shield']);
        expect(JSON.parse(files.get('_setCodeMap.json'))).toEqual({ SKY_001: 'new-recruit-id', SOR_010: '0000000010' });
        expect(files.has('Card/battlefield-marine.json')).toBeTrue();
    });

    it('translates the titles of the cards a list can hold, the newest record\'s first, and the traits, into _nameTranslations.json', function() {
        const sources = sourcesOf([
            unit('0000000010', 'Vanquish', { translatedTitles: { fr: 'Vaincre' } }),
            unit('0000000011', 'Vanquish', { translatedTitles: { fr: 'Triompher' }, printings: [{ set: 'SHD', number: 11 }] }),
            unit('0000000012', 'Luke Skywalker', { type: 'leader', translatedTitles: { fr: 'Luc' }, deployBox: 'x' }),
        ], { traitNames: { trooper: { it: 'Soldato' } } });

        const generated = generateCardData(sources, patchesOf());

        expect(generated.nameTranslations.fr).toEqual({ cardTitles: { Vanquish: 'Triompher' }, traits: {} });
        expect(generated.nameTranslations.it).toEqual({ cardTitles: {}, traits: { trooper: 'Soldato' } });
        expect(JSON.parse(renderCardData(generated).get('_nameTranslations.json'))).toEqual(generated.nameTranslations);
    });

    it('fails for a name translation patch that names no title or trait a list offers', function() {
        const patches = patchesOf({ tokenTitleTranslations: { 'No Such Token': { de: 'a', es: 'b', fr: 'c', it: 'd' } } });

        expect(() => generateCardData(sourcesOf([unit('0000000010', 'Vanquish')]), patches)).toThrowError(/nameTranslations.ts has entries for names no list offers.*\n  tokenTitleTranslations: No Such Token/);
    });
});

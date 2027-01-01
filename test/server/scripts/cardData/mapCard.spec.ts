import type { IOfficialCard, IPrinting } from '../../../../card-data/defineCard';
import { mapRecord } from '../../../../scripts/cardData/cardRecord';
import type { LocalizedTitles } from '../../../../scripts/cardData/mapCard';
import { mapCard } from '../../../../scripts/cardData/mapCard';
import type { IApiCard, IApiRelation } from '../../../../scripts/cardData/officialApi';

function relations(...names: string[]): IApiRelation[] {
    return names.map((name) => ({ id: name, slug: name.toLowerCase().replace(/ /g, '-'), name }));
}

function apiCard(type: string, fields: Partial<IApiCard>): IApiCard {
    return {
        id: 'record-1',
        cardUID: '123',
        title: 'Title',
        subtitle: null,
        unique: false,
        cost: null,
        power: null,
        hp: null,
        aspects: [],
        traits: [],
        keywords: [],
        types: relations(type),
        arenas: [],
        abilityText_html: null,
        auxiliaryText_html: null,
        reverse: null,
        ...fields,
    };
}

const printings: IPrinting[] = [{ set: 'SOR', number: 5 }];
const noTitles: LocalizedTitles = {};
const asTitled = (title: string) => title;

describe('Card data mapping', function() {
    describe('of an FFG card record', function() {
        it('keeps a unit\'s fields, leaving out the empty ones', function() {
            const card = apiCard('Unit', {
                cardUID: '42',
                title: 'Wampa',
                cost: 4,
                power: 4,
                hp: 5,
                aspects: relations('Aggression'),
                traits: relations('Creature'),
                arenas: relations('Ground'),
                abilityText_html: '<p>When Played: Draw a card.</p>',
            });

            expect(mapCard(card, printings, noTitles)).toEqual({
                id: '0000000042',
                title: 'Wampa',
                type: 'unit',
                cost: 4,
                power: 4,
                hp: 5,
                arena: 'ground',
                aspects: ['aggression'],
                traits: ['creature'],
                keywords: [],
                text: 'When Played: Draw a card.',
                printings,
            });
        });

        it('keeps its titles in the other languages where they differ from its English title, the languages in alphabetical order', function() {
            // FFG gives the English title where it has none, as it does for this record's German and Italian titles
            const titles: LocalizedTitles = {
                fr: { 'record-1': 'Triompher', 'record-2': 'Autre' },
                it: { 'record-1': 'Vanquish' },
                es: { 'record-1': 'Vencer' },
                de: {},
            };
            const record = mapCard(apiCard('Event', { title: 'Vanquish', cost: 5 }), printings, titles);

            expect(record.translatedTitles).toEqual({ es: 'Vencer', fr: 'Triompher' });
            expect(Object.keys(record.translatedTitles)).toEqual(['es', 'fr']);
        });

        it('leaves out the translated titles when every language has the English title', function() {
            const record = mapCard(apiCard('Unit', { title: 'Wampa' }), printings, { fr: { 'record-1': 'Wampa' }, de: { 'record-1': '' } });

            expect('translatedTitles' in record).toBeFalse();
        });

        it('puts aspects, traits and keywords in alphabetical order, so FFG reordering them changes no file', function() {
            const card = apiCard('Unit', {
                cost: 2,
                power: 2,
                hp: 2,
                aspects: relations('Villainy', 'Command'),
                traits: relations('Trooper', 'Imperial'),
                keywords: relations('Sentinel', 'Raid'),
                arenas: relations('Ground'),
                abilityText_html: '<p>Raid 1</p><p>Sentinel</p>',
            });

            const record = mapCard(card, printings, noTitles);

            expect([record.aspects, record.traits, record.keywords]).toEqual([['command', 'villainy'], ['imperial', 'trooper'], ['raid', 'sentinel']]);
        });

        it('takes a leader\'s deploy cost and deployed text from its back, and its Epic Action from the secondary box', function() {
            const card = apiCard('Leader', {
                title: 'Luke Skywalker',
                subtitle: 'Faithful Friend',
                unique: true,
                cost: 99,
                power: 4,
                hp: 7,
                arenas: relations('Ground'),
                abilityText_html: '<p>Action: Give a Shield token to a unit.</p>',
                auxiliaryText_html: '<p>Epic Action: Deploy this leader.</p>',
                reverse: { cost: 6, abilityText_html: '<p>On Attack: Draw a card.</p>' },
            });

            const record = mapCard(card, printings, noTitles);

            expect(record.cost).toBe(6);
            expect(record.unique).toBeTrue();
            expect(record.deployBox).toBe('On Attack: Draw a card.');
            expect(record.epicAction).toBe('Epic Action: Deploy this leader.');
            expect(record.pilotText).toBeUndefined();
        });

        it('takes a Pilot\'s secondary box as its Piloting text', function() {
            const card = apiCard('Unit', {
                cost: 2,
                power: 2,
                hp: 2,
                keywords: relations('Piloting'),
                arenas: relations('Ground'),
                auxiliaryText_html: '<p>Attached unit gets +1/+0.</p>',
            });

            const record = mapCard(card, printings, noTitles);

            expect(record.pilotText).toBe('Attached unit gets +1/+0.');
            expect(record.epicAction).toBeUndefined();
        });

        it('gives an event no power or HP, and a base no cost or power', function() {
            expect(mapCard(apiCard('Event', { cost: 2, power: 0, hp: 0 }), printings, noTitles)).toEqual(jasmine.objectContaining({ cost: 2 }));
            expect(mapCard(apiCard('Event', { cost: 2, power: 0, hp: 0 }), printings, noTitles).power).toBeUndefined();
            expect(mapCard(apiCard('Event', { cost: 2, power: 0, hp: 0 }), printings, noTitles).hp).toBeUndefined();

            const base = mapCard(apiCard('Base', { cost: 0, power: 0, hp: 30 }), printings, noTitles);

            expect(base.cost).toBeUndefined();
            expect(base.power).toBeUndefined();
            expect(base.hp).toBe(30);
        });

        it('fails for a record without exactly one card type', function() {
            expect(() => mapCard(apiCard('Unit', { types: relations('Unit', 'Upgrade') }), printings, noTitles)).toThrowError(/exactly one of leader, base, unit, event, upgrade$/);
            expect(() => mapCard(apiCard('Token', {}), printings, noTitles)).toThrowError(/exactly one of leader, base, unit, event, upgrade$/);
        });

        it('fails for a record without its text fields', function() {
            const card = apiCard('Unit', {});
            delete (card as Partial<IApiCard>).abilityText_html;

            expect(() => mapCard(card, printings, noTitles)).toThrowError(/abilityText_html/);
        });
    });

    describe('of a record to the engine\'s card data', function() {
        it('fills in what the record leaves out, with the keys in the order the card files have them', function() {
            const record: IOfficialCard = { id: '0000000042', title: 'Wampa', type: 'unit', cost: 4, power: 4, hp: 5, arena: 'ground', aspects: ['aggression'], traits: ['creature'], keywords: [], printings };

            expect(JSON.stringify(mapRecord(record, asTitled))).toBe(JSON.stringify({
                title: 'Wampa',
                subtitle: '',
                cost: 4,
                hp: 5,
                power: 4,
                text: '',
                deployBox: null,
                epicAction: '',
                unique: false,
                rules: null,
                upgradePower: null,
                upgradeHp: null,
                id: '0000000042',
                aspects: ['aggression'],
                traits: ['creature'],
                arena: 'ground',
                keywords: [],
                types: ['unit'],
                internalName: 'wampa',
            }));
        });

        it('gives an upgrade with stats its power and HP as upgrade stats', function() {
            const record: IOfficialCard = { id: '0000000043', title: 'Academy Training', type: 'upgrade', cost: 2, power: 2, hp: 2, aspects: [], traits: ['learned'], keywords: [], printings };

            const card = mapRecord(record, asTitled);

            expect(card.upgradePower).toBe(2);
            expect(card.upgradeHp).toBe(2);
        });

        it('gives a Pilot its Piloting text and no Epic Action', function() {
            const record: IOfficialCard = { id: '0000000044', title: 'Pilot', type: 'unit', cost: 2, power: 2, hp: 2, arena: 'ground', aspects: [], traits: [], keywords: ['piloting'], pilotText: 'Attached unit gets +1/+0.', printings };

            const card = mapRecord(record, asTitled);

            expect(card.epicAction).toBeNull();
            expect(card.pilotText).toBe('Attached unit gets +1/+0.');
        });

        it('uses the corrected title for the title and internal name, with straight quotes', function() {
            const record: IOfficialCard = { id: '0000000045', title: 'Benthic “Two Tubes”', subtitle: 'The War Has Just Begun', type: 'unit', cost: 2, power: 2, hp: 2, arena: 'ground', aspects: [], traits: [], keywords: [], printings };

            const card = mapRecord(record, (title) => title.replace('Two', 'Too'));

            expect(card.title).toBe('Benthic "Too Tubes"');
            expect(card.internalName).toBe('benthic-too-tubes#the-war-has-just-begun');
        });
    });
});

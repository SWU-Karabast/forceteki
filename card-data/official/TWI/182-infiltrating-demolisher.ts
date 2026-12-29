// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: e5773837b398b7be
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6623894685',
    title: 'Infiltrating Demolisher',
    translatedTitles: { de: 'Infiltrierender Vernichter', es: 'Demoledor infiltrado', fr: 'Démolisseur Infiltré', it: 'Demolitore Infiltrato' },
    type: 'unit',
    cost: 4,
    power: 4,
    hp: 5,
    arena: 'ground',
    aspects: ['cunning', 'villainy'],
    traits: ['droid', 'separatist'],
    keywords: ['exploit', 'saboteur'],
    text: 'Exploit 1 (While playing this card, defeat up to 1 unit you control. This card costs 2 resources less for each unit defeated this way.)\nSaboteur (When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)',
    printings: [
        { set: 'TWI', number: 182 },
    ],
});

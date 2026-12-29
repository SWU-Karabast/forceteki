// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 85dbe29cb6419114
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3589814405',
    title: 'Tactical Droid Commander',
    translatedTitles: { de: 'Taktikdroiden-Commander', es: 'Droide táctico comandante', fr: 'Commandant Droïde Tactique', it: 'Droide Comandante Tattico' },
    type: 'unit',
    cost: 5,
    power: 4,
    hp: 4,
    arena: 'ground',
    aspects: ['cunning', 'villainy'],
    traits: ['droid', 'separatist'],
    keywords: ['exploit'],
    text: 'Exploit 2\nWhen you play another Separatist unit: You may exhaust a unit that costs the same as or less than the played unit.',
    printings: [
        { set: 'TWI', number: 184 },
    ],
});

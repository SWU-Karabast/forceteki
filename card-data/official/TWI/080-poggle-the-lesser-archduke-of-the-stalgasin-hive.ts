// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: e664787f9bebe2bc
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9610332938',
    title: 'Poggle the Lesser',
    subtitle: 'Archduke of the Stalgasin Hive',
    translatedTitles: { de: 'Poggle der Geringere', es: 'Poggle el Menor', fr: 'Poggle le Bref', it: 'Poggle il Minore' },
    type: 'unit',
    unique: true,
    cost: 2,
    power: 1,
    hp: 4,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['official', 'separatist'],
    keywords: [],
    text: 'When you play another unit: You may exhaust this unit. If you do, create a Battle Droid token.',
    printings: [
        { set: 'TWI', number: 80 },
    ],
});

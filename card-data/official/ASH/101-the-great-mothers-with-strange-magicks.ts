// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f528c46c3f7476c7
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5392982470',
    title: 'The Great Mothers',
    subtitle: 'With Strange Magicks',
    translatedTitles: { de: 'Die Großen Mütter', es: 'Las Grandes Madres', fr: 'Les Grandes Matriarches', it: 'Grandi Madri' },
    type: 'unit',
    unique: true,
    cost: 7,
    power: 6,
    hp: 7,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['force', 'night'],
    keywords: ['support'],
    text: 'Support\nWhen Attack Ends: If this unit dealt combat damage to 1 or more non-leader units, defeat those units.',
    printings: [
        { set: 'ASH', number: 101 },
    ],
});

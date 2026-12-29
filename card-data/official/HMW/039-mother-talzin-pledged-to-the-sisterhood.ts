// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 77d0cd9560225de9
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7923280265',
    title: 'Mother Talzin',
    subtitle: 'Pledged to the Sisterhood',
    translatedTitles: { de: 'Mutter Talzin', es: 'Madre Talzin', fr: 'Mère Talzin', it: 'Madre Talzin' },
    type: 'unit',
    unique: true,
    cost: 3,
    power: 3,
    hp: 4,
    arena: 'ground',
    aspects: ['aggression', 'vigilance'],
    traits: ['force', 'night'],
    keywords: ['raid', 'restore'],
    text: 'Raid 1\nEach other friendly unit gains Restore 1.',
    printings: [
        { set: 'HMW', number: 39 },
    ],
});

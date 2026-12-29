// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 068b438d1888e89e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3491132056',
    title: 'Supreme Leader Snoke',
    subtitle: 'Darkness Rising',
    translatedTitles: { de: 'Oberster Anführer Snoke', es: 'Líder supremo Snoke', fr: 'Suprême Leader Snoke', it: 'Leader Supremo Snoke' },
    type: 'unit',
    unique: true,
    cost: 8,
    power: 8,
    hp: 6,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['first order', 'force', 'official'],
    keywords: ['overwhelm'],
    text: 'Overwhelm\nWhen Played: Deal 4 damage to each other unit. Draw a card for each friendly unit defeated this way.',
    printings: [
        { set: 'IC27', number: 109 },
    ],
});

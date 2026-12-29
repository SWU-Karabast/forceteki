// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 8360e2f899a02bbc
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0564229530',
    title: 'Old Daka',
    subtitle: 'Oldest and Wisest',
    translatedTitles: { de: 'Die Alte Daka', es: 'La vieja Daka', fr: 'Vieille Daka', it: 'Vecchia Daka' },
    type: 'unit',
    unique: true,
    cost: 5,
    power: 6,
    hp: 6,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['force', 'night'],
    keywords: [],
    text: 'When Played: You may defeat a friendly Night unit not named Old Daka. Then, you may play that unit from your discard pile for free.',
    printings: [
        { set: 'LOF', number: 36 },
    ],
});

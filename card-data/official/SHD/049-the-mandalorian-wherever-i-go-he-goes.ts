// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 3ede2e010fbd0681
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6585115122',
    title: 'The Mandalorian',
    subtitle: 'Wherever I Go, He Goes',
    translatedTitles: { de: 'Der Mandalorianer', es: 'El mandaloriano', fr: 'Le Mandalorien', it: 'Mandaloriano' },
    type: 'unit',
    unique: true,
    cost: 6,
    power: 5,
    hp: 6,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['bounty hunter', 'mandalorian'],
    keywords: ['sentinel'],
    text: 'Sentinel\nWhen Played: You may heal all damage from a unit that costs 2 or less and give 2 Shield tokens to it.',
    printings: [
        { set: 'SHD', number: 49 },
    ],
});

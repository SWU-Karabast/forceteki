// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: caeb3f6765d75efd
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2560835268',
    title: 'The Armorer',
    subtitle: 'Survival Is Strength',
    translatedTitles: { de: 'Die Waffenmeisterin', es: 'La Armera', fr: 'L\'Armurière', it: 'Armaiola' },
    type: 'unit',
    unique: true,
    cost: 5,
    power: 3,
    hp: 5,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['mandalorian'],
    keywords: [],
    text: 'When Played: Give a Shield token to each of up to 3 Mandalorian units.',
    printings: [
        { set: 'SHD', number: 47 },
    ],
});

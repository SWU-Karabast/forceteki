// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b6046b9c9a8f9d1a
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5184505570',
    title: 'Chimaera',
    subtitle: 'Reinforcing the Center',
    translatedTitles: { es: 'Quimera' },
    type: 'unit',
    unique: true,
    cost: 6,
    power: 5,
    hp: 6,
    arena: 'space',
    aspects: ['vigilance', 'villainy'],
    traits: ['capital ship', 'imperial', 'vehicle'],
    keywords: [],
    text: 'When Played: You may use a “When Defeated” ability on another friendly unit.\nWhen Defeated: Create 2 TIE Fighter tokens.',
    printings: [
        { set: 'JTL', number: 39 },
    ],
});

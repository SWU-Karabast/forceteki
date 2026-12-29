// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 1a9b45f4c28ff876
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7072861308',
    title: 'Profundity',
    subtitle: 'We Fight!',
    translatedTitles: { es: 'Profundidad' },
    type: 'unit',
    unique: true,
    cost: 9,
    power: 8,
    hp: 9,
    arena: 'space',
    aspects: ['aggression', 'heroism'],
    traits: ['capital ship', 'rebel', 'vehicle'],
    keywords: ['overwhelm'],
    text: 'Overwhelm\nWhen Played/When Defeated: Choose a player. They discard a card from their hand. Then, if they have more cards in their hand than you, they discard a card from their hand.',
    printings: [
        { set: 'JTL', number: 154 },
    ],
});

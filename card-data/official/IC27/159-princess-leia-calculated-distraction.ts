// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 1e2ce5aae315547e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8471993239',
    title: 'Princess Leia',
    subtitle: 'Calculated Distraction',
    translatedTitles: { de: 'Prinzessin Leia', es: 'Princesa Leia', fr: 'Princesse Leia', it: 'Principessa Leia' },
    type: 'unit',
    unique: true,
    cost: 5,
    power: 5,
    hp: 5,
    arena: 'ground',
    aspects: ['cunning', 'heroism'],
    traits: ['official', 'rebel'],
    keywords: [],
    text: 'When Played/On Attack: Exhaust up to 2 units in the same arena with combined cost 4 or less.',
    printings: [
        { set: 'IC27', number: 159 },
    ],
});

// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 49127920d88a142d
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9288795472',
    title: 'Second Sister',
    subtitle: 'Seeking the Holocron',
    translatedTitles: { de: 'Zweite Schwester', es: 'La Segunda Hermana', fr: 'La Deuxième Sœur', it: 'Seconda Sorella' },
    type: 'unit',
    unique: true,
    cost: 4,
    power: 3,
    hp: 6,
    arena: 'ground',
    aspects: ['cunning', 'villainy'],
    traits: ['force', 'imperial', 'inquisitor'],
    keywords: [],
    text: 'On Attack: You may discard 2 cards from your deck. For each Force card discarded this way, ready a resource.',
    printings: [
        { set: 'LOF', number: 184 },
    ],
});

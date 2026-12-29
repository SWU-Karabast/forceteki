// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 26ab482ed2aa8f7f
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1708605474',
    title: 'Dagoyan Master',
    translatedTitles: { de: 'Dagoyanischer Meister', es: 'Maestro dagoyano', fr: 'Maître Dagoyan', it: 'Maestro Dagoyan' },
    type: 'unit',
    cost: 5,
    power: 5,
    hp: 5,
    arena: 'ground',
    aspects: ['command'],
    traits: ['force'],
    keywords: [],
    text: 'When Played/When Defeated: You may use the Force (lose your Force token). If you do, search the top 5 cards of your deck for a Force unit, reveal it, and draw it. (Put the other cards on the bottom of your deck in a random order.)',
    printings: [
        { set: 'LOF', number: 115 },
    ],
});

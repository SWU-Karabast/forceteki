// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 062a9ee574d976eb
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8833191722',
    title: 'Never Tell Me the Odds',
    translatedTitles: { de: 'Erzähl mir nie, wie meine Chancen stehen', es: 'No me hables de probabilidades', fr: 'Moi et les Probabilités', it: 'Non Ti Ho Chiesto Pronostici' },
    type: 'event',
    cost: 3,
    aspects: ['cunning', 'heroism'],
    traits: ['gambit'],
    keywords: [],
    text: 'Discard 3 cards from an opponent\'s deck and 3 cards from your deck. Deal damage to a unit equal to the number of cards with an odd cost discarded this way.',
    printings: [
        { set: 'JTL', number: 208 },
    ],
});

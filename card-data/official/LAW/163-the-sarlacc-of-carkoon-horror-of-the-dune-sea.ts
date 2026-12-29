// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: c58f60a12eb46614
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6089627415',
    title: 'The Sarlacc of Carkoon',
    subtitle: 'Horror of the Dune Sea',
    translatedTitles: { de: 'Sarlacc von Carkoon', es: 'El sarlacc de Carkoon', fr: 'Le Sarlacc de Carkoon', it: 'Sarlacc di Carkoon' },
    type: 'unit',
    unique: true,
    cost: 8,
    power: 8,
    hp: 9,
    arena: 'ground',
    aspects: ['command'],
    traits: ['creature'],
    keywords: [],
    text: 'On Attack: Put a unit from your discard pile on the bottom of your deck. Deal damage equal to that unit\'s power to an enemy ground unit.',
    printings: [
        { set: 'LAW', number: 163 },
    ],
});

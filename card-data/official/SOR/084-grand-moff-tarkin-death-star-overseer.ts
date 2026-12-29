// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 1b336353e6de1023
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9266336818',
    title: 'Grand Moff Tarkin',
    subtitle: 'Death Star Overseer',
    translatedTitles: { de: 'Großmoff Tarkin', es: 'Gran moff Tarkin' },
    type: 'unit',
    unique: true,
    cost: 4,
    power: 2,
    hp: 3,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['imperial', 'official'],
    keywords: [],
    text: 'When Played: Search the top 5 cards of your deck for up to 2 IMPERIAL cards, reveal them, and draw them. (Put the other cards on the bottom of your deck in a random order.)',
    printings: [
        { set: 'SOR', number: 84 },
    ],
});

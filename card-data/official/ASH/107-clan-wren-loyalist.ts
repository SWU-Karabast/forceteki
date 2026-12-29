// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 937c83c67f561f03
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0447040261',
    title: 'Clan Wren Loyalist',
    translatedTitles: { de: 'Loyalist vom Clan Wren', es: 'Leal al clan Wren', fr: 'Loyaliste du Clan Wren', it: 'Lealista del Clan Wren' },
    type: 'unit',
    cost: 3,
    power: 3,
    hp: 2,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['mandalorian', 'trooper'],
    keywords: [],
    text: 'When Played: Search the top 5 cards of your deck for a card that shares a Trait with a unit you control, reveal it, and draw it. (Put the other cards on the bottom of your deck in a random order.)',
    printings: [
        { set: 'ASH', number: 107 },
    ],
});

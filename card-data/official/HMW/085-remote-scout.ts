// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 6556b12d607b1a41
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0355252777',
    title: 'Remote Scout',
    translatedTitles: { de: 'Scout in der Wildnis', es: 'Explorador adelantado', fr: 'Éclaireur Isolé', it: 'Esploratore Remoto' },
    type: 'unit',
    cost: 2,
    power: 1,
    hp: 3,
    arena: 'ground',
    aspects: ['vigilance'],
    traits: ['imperial', 'trooper'],
    keywords: [],
    text: 'When Played: Search the top 8 cards of your deck for an upgrade, reveal it, and draw it. (Put the other cards on the bottom of your deck in a random order.)',
    printings: [
        { set: 'HMW', number: 85 },
    ],
});

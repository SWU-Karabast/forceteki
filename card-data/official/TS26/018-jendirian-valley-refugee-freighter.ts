// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: d425e67830573d6e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1994755867',
    title: 'Jendirian Valley',
    subtitle: 'Refugee Freighter',
    translatedTitles: { es: 'Valle Jendiriano' },
    type: 'unit',
    unique: true,
    cost: 4,
    power: 1,
    hp: 5,
    arena: 'space',
    aspects: ['command', 'vigilance'],
    traits: ['republic', 'transport', 'vehicle'],
    keywords: ['restore'],
    text: 'Restore 1\nWhen Played: Search the top 8 cards of your deck for a card and resource it. (Put the other cards on the bottom of your deck in a random order.)',
    printings: [
        { set: 'TS26', number: 18 },
    ],
});

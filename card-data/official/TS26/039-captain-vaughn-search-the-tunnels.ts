// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 8ac23f1cc4fe327a
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6443803946',
    title: 'Captain Vaughn',
    subtitle: 'Search the Tunnels',
    translatedTitles: { es: 'Capitán Vaughn', fr: 'Capitaine Vaughn', it: 'Capitano Vaughn' },
    type: 'unit',
    unique: true,
    cost: 3,
    power: 2,
    hp: 5,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['clone', 'republic', 'trooper'],
    keywords: ['grit'],
    text: 'Grit\nWhen Defeated: Search the top 3 cards of your deck for a card and draw it. Then, put a card from your hand on top of your deck. (Put the other cards on the bottom of your deck in a random order.)',
    printings: [
        { set: 'TS26', number: 39 },
    ],
});

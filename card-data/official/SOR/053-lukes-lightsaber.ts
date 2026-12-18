// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: dcfc90fdf70e73d3
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6903722220',
    title: 'Luke\'s Lightsaber',
    type: 'upgrade',
    unique: true,
    cost: 2,
    power: 3,
    hp: 1,
    aspects: ['heroism', 'vigilance'],
    traits: ['item', 'lightsaber', 'weapon'],
    keywords: [],
    text: 'Attach to a non-Vehicle unit.\n\nWhen Played: If attached unit is Luke Skywalker, heal all damage from him and give a Shield token to him.',
    printings: [
        { set: 'SOR', number: 53 },
    ],
});

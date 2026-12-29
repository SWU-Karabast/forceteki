// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b89b5b5089931994
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0001065356',
    title: 'Grand Moff Tarkin',
    subtitle: 'Cracking Down on Lothal',
    translatedTitles: { de: 'Großmoff Tarkin', es: 'Gran moff Tarkin' },
    type: 'unit',
    unique: true,
    cost: 5,
    power: 3,
    hp: 6,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['imperial', 'official'],
    keywords: ['sentinel'],
    text: 'Each friendly unit with Sentinel gets +1/+1.',
    printings: [
        { set: 'IC27', number: 23 },
    ],
});

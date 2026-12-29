// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 84d7b85f39b6159e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4893108887',
    title: 'Grand Moff Tarkin',
    subtitle: 'Taking Krennic\'s Achievement',
    translatedTitles: { de: 'Großmoff Tarkin', es: 'Gran moff Tarkin' },
    type: 'unit',
    unique: true,
    cost: 6,
    power: 2,
    hp: 6,
    arena: 'ground',
    aspects: ['cunning', 'villainy'],
    traits: ['imperial', 'official'],
    keywords: [],
    text: 'When Played: Take control of an enemy non-leader Vehicle unit. When this unit leaves play, that unit\'s owner takes control of that unit.',
    printings: [
        { set: 'SEC', number: 192 },
    ],
});

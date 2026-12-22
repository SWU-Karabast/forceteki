// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: dd6616360d065ca5
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2254545413',
    title: 'Lando Calrissian',
    subtitle: 'Eyes Open',
    type: 'unit',
    unique: true,
    cost: 5,
    power: 4,
    hp: 5,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['rebel', 'underworld'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)\nWhile this unit is defending, the attacker gets –1/–0.',
    printings: [
        { set: 'LAW', number: 108 },
    ],
});

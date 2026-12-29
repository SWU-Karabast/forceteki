// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a5f23b8088264788
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2953532086',
    title: 'Bith Brute',
    translatedTitles: { de: 'Brutaler Bith', es: 'Bruto bith', fr: 'Brute Bith', it: 'Bruto Bith' },
    type: 'unit',
    cost: 3,
    power: 4,
    hp: 3,
    arena: 'ground',
    aspects: ['aggression', 'vigilance'],
    traits: ['underworld'],
    keywords: ['saboteur', 'sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)\nSaboteur (When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)',
    printings: [
        { set: 'LAW', number: 49 },
    ],
});

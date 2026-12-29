// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 27b006e43b7c5d88
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0277841277',
    title: 'Commander Pyre',
    subtitle: 'Golden Menace',
    translatedTitles: { es: 'Comandante Pyre', fr: 'Commandant Pyre', it: 'Comandante Pyre' },
    type: 'unit',
    unique: true,
    cost: 2,
    power: 3,
    hp: 3,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['first order', 'trooper'],
    keywords: ['saboteur'],
    text: 'Saboteur (When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)',
    printings: [
        { set: 'IC27', number: 98 },
    ],
});

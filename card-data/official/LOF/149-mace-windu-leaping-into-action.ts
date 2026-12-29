// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 2c9c3d2bf3fd99d0
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9757688123',
    title: 'Mace Windu',
    subtitle: 'Leaping into Action',
    type: 'unit',
    unique: true,
    cost: 6,
    power: 6,
    hp: 6,
    arena: 'ground',
    aspects: ['aggression', 'heroism'],
    traits: ['force', 'jedi', 'republic'],
    keywords: ['overwhelm'],
    text: 'Overwhelm (When attacking an enemy unit, deal excess damage to the opponent\'s base.)\nWhen Played: You may use the Force (lose your Force token). If you do, deal 4 damage to a unit.',
    printings: [
        { set: 'LOF', number: 149 },
    ],
});

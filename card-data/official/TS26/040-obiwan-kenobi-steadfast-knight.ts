// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f3d088566b802d51
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8997739660',
    title: 'Obi-Wan Kenobi',
    subtitle: 'Steadfast Knight',
    type: 'unit',
    unique: true,
    cost: 3,
    power: 4,
    hp: 4,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['force', 'jedi', 'republic'],
    keywords: ['restore'],
    text: 'Other friendly Republic units gain Restore 1. (When they attack, heal 1 damage from your base.)',
    printings: [
        { set: 'TS26', number: 40 },
    ],
});

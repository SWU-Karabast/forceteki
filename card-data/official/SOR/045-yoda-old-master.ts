// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 7a249ac8ea8c7f2a
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4405415770',
    title: 'Yoda',
    subtitle: 'Old Master',
    type: 'unit',
    unique: true,
    cost: 3,
    power: 2,
    hp: 4,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['force', 'jedi'],
    keywords: ['restore'],
    text: 'Restore 2 (When this unit attacks, heal 2 damage from your base.)\n\nWhen Defeated: Choose any number of players. They each draw a card.',
    printings: [
        { set: 'SOR', number: 45 },
    ],
});

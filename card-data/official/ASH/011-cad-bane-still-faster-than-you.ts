// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 89dcda0b31c83fae
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5648009238',
    title: 'Cad Bane',
    subtitle: 'Still Faster than You',
    type: 'leader',
    unique: true,
    cost: 6,
    power: 4,
    hp: 7,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['bounty hunter', 'underworld'],
    keywords: ['overwhelm'],
    text: 'Action [Exhaust]: Deal 1 damage to a unit with 2 or more remaining HP.',
    deployBox: 'Overwhelm (When attacking an enemy unit, deal excess damage to the opponent\'s base.)\nOn Attack: You may deal 1 damage to a unit with 2 or more remaining HP.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
    printings: [
        { set: 'ASH', number: 11 },
    ],
});

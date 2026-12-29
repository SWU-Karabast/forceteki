// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 2e8ae23af818cf9d
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4352150438',
    title: 'Rey',
    subtitle: 'More Than a Scavenger',
    type: 'leader',
    unique: true,
    cost: 6,
    power: 2,
    hp: 6,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['force', 'fringe'],
    keywords: ['restore'],
    text: 'Action [1 resource, Exhaust]: Give an Experience token to a unit with 2 or less power.',
    deployBox: 'Restore 3 (When this unit attacks, heal 3 damage from your base.)\nOn Attack: You may give an Experience token to a unit with 2 or less power.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
    printings: [
        { set: 'SHD', number: 4 },
    ],
});

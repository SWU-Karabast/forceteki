// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: e7f23cb64acec0ff
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3187874229',
    title: 'Cassian Andor',
    subtitle: 'Dedicated to the Rebellion',
    type: 'leader',
    unique: true,
    cost: 6,
    power: 4,
    hp: 6,
    arena: 'ground',
    aspects: ['aggression', 'heroism'],
    traits: ['rebel'],
    keywords: ['saboteur'],
    text: 'Action [1 resource, Exhaust]: If you\'ve dealt 3 or more damage to an enemy base this phase, draw a card.',
    deployBox: 'Saboteur (When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)\n\nWhen you deal damage to an enemy base: You may draw a card. Use this ability only once each round.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
    printings: [
        { set: 'SOR', number: 13 },
    ],
});

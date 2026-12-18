// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b429fe3312f9e31c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8777351722',
    title: 'Anakin Skywalker',
    subtitle: 'What it Takes to Win',
    type: 'leader',
    unique: true,
    cost: 6,
    power: 4,
    hp: 7,
    arena: 'ground',
    aspects: ['aggression', 'heroism'],
    traits: ['force', 'jedi', 'republic'],
    keywords: ['overwhelm'],
    text: 'Action [Exhaust, deal 2 damage to your base]: Attack with a unit. If it\'s attacking a unit, it gets +2/+0 for this attack.',
    deployBox: 'Overwhelm (When attacking an enemy unit, deal excess damage to the opponent’s base.)\nThis unit gets +1/+0 for every 5 damage on your base.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
    printings: [
        { set: 'TWI', number: 12 },
    ],
});

// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: efe7ea851072c0b7
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6461101372',
    title: 'Maul',
    subtitle: 'A Rival in Darkness',
    type: 'leader',
    unique: true,
    cost: 6,
    power: 6,
    hp: 6,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['force', 'underworld'],
    keywords: ['overwhelm'],
    text: 'Action [Exhaust]: Attack with a unit. It gains Overwhelm for this attack. (When attacking an enemy unit, deal excess damage to the opponent\'s base.)',
    deployBox: 'Overwhelm\nEach other friendly unit gains Overwhelm.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
    printings: [
        { set: 'TWI', number: 9 },
    ],
});

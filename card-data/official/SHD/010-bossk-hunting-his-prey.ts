// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 0870a2f1a050e84a
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2526288781',
    title: 'Bossk',
    subtitle: 'Hunting His Prey',
    type: 'leader',
    unique: true,
    cost: 5,
    power: 4,
    hp: 6,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['bounty hunter', 'underworld'],
    keywords: ['bounty'],
    text: 'Action [Exhaust]: Deal 1 damage to a unit with a Bounty. You may give it +1/+0 for this phase.',
    deployBox: 'When you collect a bounty: You may collect that bounty again. Use this ability only once each round.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'SHD', number: 10 },
    ],
});

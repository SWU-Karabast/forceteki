// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 7231e05b71ab9483
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2762251208',
    title: 'Rey',
    subtitle: 'Nobody',
    type: 'leader',
    unique: true,
    cost: 7,
    power: 6,
    hp: 8,
    arena: 'ground',
    aspects: ['aggression', 'heroism'],
    traits: ['force', 'resistance'],
    keywords: [],
    text: 'Action [Exhaust]: If you played a non-unit Force card this phase, deal 1 damage to a unit.',
    deployBox: 'When Deployed: You may discard your hand. If you do, draw 2 cards.',
    epicAction: 'Epic Action: If you control 7 or more resources, deploy this leader.',
    printings: [
        { set: 'LOF', number: 12 },
    ],
});

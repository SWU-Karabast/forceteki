// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a02b4d6f46a1bce7
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9226435975',
    title: 'Han Solo',
    subtitle: 'Worth the Risk',
    type: 'leader',
    unique: true,
    cost: 5,
    power: 3,
    hp: 6,
    arena: 'ground',
    aspects: ['aggression', 'heroism'],
    traits: ['underworld'],
    keywords: [],
    text: 'Action [Exhaust]: Play a unit from your hand. It costs 1 resource less. Deal 2 damage to it.',
    deployBox: 'Action: Play a unit from your hand. It costs 1 resource less. Deal 2 damage to it.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'SHD', number: 13 },
    ],
});

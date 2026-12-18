// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f473e09fe1ae2acd
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5846322081',
    title: 'Grand Admiral Thrawn',
    subtitle: '...How Unfortunate',
    type: 'leader',
    unique: true,
    cost: 6,
    power: 4,
    hp: 7,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['imperial', 'official'],
    keywords: [],
    text: 'When you use a “When Defeated” ability: You may exhaust this leader. If you do, use that ability again.',
    deployBox: 'When you use a “When Defeated” ability: You may use that ability again. Use this ability only once each round.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
    printings: [
        { set: 'JTL', number: 2 },
    ],
});

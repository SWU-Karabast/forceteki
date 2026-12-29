// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: e02a97af6a7881ab
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0319685377',
    title: 'Maul',
    subtitle: 'Collective Ambition',
    type: 'leader',
    unique: true,
    cost: 7,
    power: 5,
    hp: 9,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['force', 'underworld'],
    keywords: [],
    text: 'Action [Exhaust]: Choose a unit. If it has more different keywords than it has Experience tokens on it, give an Experience token to it and deal 1 damage to it.',
    deployBox: 'When Deployed/On Attack: Choose a unit. If it has more different keywords than it has Experience tokens on it, give an Experience token to it and deal 1 damage to it.',
    epicAction: 'Epic Action: If you control 7 or more resources, deploy this leader.',
    printings: [
        { set: 'TS26', number: 3 },
    ],
});

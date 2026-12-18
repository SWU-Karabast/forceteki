// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 6c5b37a52f040bb7
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4628885755',
    title: 'Mace Windu',
    subtitle: 'Vaapad Form Master',
    type: 'leader',
    unique: true,
    cost: 7,
    power: 5,
    hp: 8,
    arena: 'ground',
    aspects: ['aggression', 'heroism'],
    traits: ['force', 'jedi', 'republic'],
    keywords: [],
    text: 'Action [1 resource, Exhaust]: Deal 1 damage to a damaged enemy unit. Then, if it has 5 or more damage on it, deal 1 damage to it.',
    deployBox: 'When Deployed: Deal 2 damage to each damaged enemy unit.',
    epicAction: 'Epic Action: If you control 7 or more resources, deploy this leader.',
    printings: [
        { set: 'TWI', number: 13 },
    ],
});

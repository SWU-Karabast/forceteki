// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b31b38939e96a202
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2358113881',
    title: 'Quinlan Vos',
    subtitle: 'Sticking the Landing',
    type: 'leader',
    unique: true,
    cost: 5,
    power: 3,
    hp: 7,
    arena: 'ground',
    aspects: ['cunning', 'heroism'],
    traits: ['force', 'jedi', 'republic'],
    keywords: [],
    text: 'When you play a unit: You may exhaust this leader. If you do, deal 1 damage to an enemy unit that costs the same as the played unit.',
    deployBox: 'When you play a unit: You may deal 1 damage to an enemy unit that costs the same as or less than the played unit.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'TWI', number: 18 },
    ],
});

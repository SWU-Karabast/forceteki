// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 32f8851517c020e8
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8943696478',
    title: 'Admiral Holdo',
    subtitle: 'We\'re Not Alone',
    type: 'leader',
    unique: true,
    cost: 6,
    power: 3,
    hp: 8,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['official', 'resistance'],
    keywords: [],
    text: 'Action [1 resource, Exhaust]: Give a Resistance unit or a unit with a Resistance upgrade on it +2/+2 for this phase.',
    deployBox: 'On Attack: You may give another Resistance unit or a unit with a Resistance upgrade on it +2/+2 for this phase.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
    printings: [
        { set: 'JTL', number: 7 },
    ],
});

// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f477cb4ac00f1e84
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2792883006',
    title: 'Rex',
    subtitle: 'No Other Option',
    type: 'leader',
    unique: true,
    cost: 6,
    power: 5,
    hp: 6,
    arena: 'ground',
    aspects: ['aggression', 'heroism'],
    traits: ['clone', 'trooper'],
    keywords: [],
    text: 'Action [Exhaust, ready an exhausted enemy unit]: The next event you play this phase costs 1 resource less.',
    deployBox: 'On Attack: You may ready an exhausted enemy unit. If you do, the next event you play this phase costs 2 resources less.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
    printings: [
        { set: 'TS26', number: 6 },
    ],
});

// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 0c3e4aa0f1f8b6fc
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1627648051',
    title: 'Director Krennic',
    subtitle: 'Amidst My Achievement',
    type: 'leader',
    unique: true,
    cost: 7,
    power: 4,
    hp: 9,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['imperial', 'official'],
    keywords: [],
    text: 'Action [Exhaust, defeat a friendly unit]: Create a Credit token.',
    deployBox: 'When Deployed: Another friendly unit deals damage equal to its power to an enemy unit.',
    epicAction: 'Epic Action: If you control 7 or more resources, deploy this leader.',
    printings: [
        { set: 'LAW', number: 8 },
    ],
});

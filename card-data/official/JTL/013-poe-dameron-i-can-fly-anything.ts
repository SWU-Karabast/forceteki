// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 65b5c235efa4708c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8520821318',
    title: 'Poe Dameron',
    subtitle: 'I Can Fly Anything',
    type: 'leader',
    unique: true,
    cost: 5,
    power: 4,
    hp: 6,
    arena: 'ground',
    aspects: ['aggression', 'heroism'],
    traits: ['pilot', 'resistance'],
    keywords: [],
    text: 'Action [1 resource, Exhaust]: Flip this leader and attach him as an upgrade to a friendly Vehicle unit without a Pilot on it.',
    deployBox: '\nAction [1 resource]: Attach this upgrade to a friendly Vehicle unit without a Pilot on it. Use this ability only once each round.\n',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader (as a unit).',
    printings: [
        { set: 'JTL', number: 13 },
    ],
});

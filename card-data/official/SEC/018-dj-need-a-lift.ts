// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 6dbccd9367241a89
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6210710937',
    title: 'DJ',
    subtitle: 'Need a Lift?',
    type: 'leader',
    unique: true,
    cost: 6,
    power: 4,
    hp: 6,
    arena: 'ground',
    aspects: ['cunning', 'cunning'],
    traits: ['underworld'],
    keywords: ['saboteur'],
    text: 'Action [Exhaust]: Choose a friendly unit. If you do, play a unit from your hand. It costs 1 resource less. The chosen unit captures it. (When Played abilities resolve after the unit is captured.)',
    deployBox: 'Saboteur\nFriendly units that are rescued enter play ready.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
    printings: [
        { set: 'SEC', number: 18 },
    ],
});

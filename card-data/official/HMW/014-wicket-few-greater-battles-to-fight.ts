// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 9e41eb9adac01221
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8333035317',
    title: 'Wicket',
    subtitle: 'Few Greater Battles to Fight',
    type: 'leader',
    unique: true,
    cost: 4,
    power: 2,
    hp: 5,
    arena: 'ground',
    aspects: ['aggression', 'heroism'],
    traits: ['ewok'],
    keywords: [],
    text: 'When a friendly unit attacks a unit that costs more than it: You may exhaust this leader. If you do, draw a card.',
    deployBox: 'On Attack: If you control a unit that costs 3 or less, draw a card.',
    epicAction: 'Epic Action: If you control 4 or more resources, deploy this leader.',
    printings: [
        { set: 'HMW', number: 14 },
    ],
});

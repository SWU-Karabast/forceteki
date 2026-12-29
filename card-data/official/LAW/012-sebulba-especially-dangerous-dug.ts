// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 3e3de3a3a676d73f
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6320413972',
    title: 'Sebulba',
    subtitle: 'Especially Dangerous Dug',
    type: 'leader',
    unique: true,
    cost: 4,
    power: 2,
    hp: 5,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['fringe'],
    keywords: ['raid'],
    text: 'Action [Exhaust, discard a card from your deck]: A friendly unit gains Raid 1 for this phase.',
    deployBox: 'Raid 1\nOn Attack: Discard a card from your deck.',
    epicAction: 'Epic Action: If you control 4 or more resources, deploy this leader.',
    printings: [
        { set: 'LAW', number: 12 },
    ],
});

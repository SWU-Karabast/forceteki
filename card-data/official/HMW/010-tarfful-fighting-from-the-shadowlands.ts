// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: bc0ae16aabd15f18
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8831574910',
    title: 'Tarfful',
    subtitle: 'Fighting from the Shadowlands',
    type: 'leader',
    unique: true,
    cost: 6,
    power: 3,
    hp: 7,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['rebel', 'wookiee'],
    keywords: ['sentinel'],
    text: 'Action [2 resources, Exhaust, discard a card from your hand]: Create a Beast token.',
    deployBox: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)\nOn Attack: You may pay 1 resource. If you do, create a Beast token.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
    printings: [
        { set: 'HMW', number: 10 },
    ],
});

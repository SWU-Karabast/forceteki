// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 0c79cf37f82a5c6d
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2912358777',
    title: 'Grand Moff Tarkin',
    subtitle: 'Oversector Governor',
    type: 'leader',
    unique: true,
    cost: 5,
    power: 2,
    hp: 7,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['imperial', 'official'],
    keywords: [],
    text: 'Action [1 resource, Exhaust]: Give an Experience token to an IMPERIAL unit.',
    deployBox: 'On Attack: You may give an Experience token to another IMPERIAL unit.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'SOR', number: 7 },
    ],
});

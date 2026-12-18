// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 4f59250d3d85154c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2626264815',
    title: 'Vel Sartha',
    subtitle: 'Aldhani Insurgent',
    type: 'leader',
    unique: true,
    cost: 6,
    power: 4,
    hp: 7,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['rebel'],
    keywords: [],
    text: 'Action [Exhaust]: Give an Experience token to a unit. An opponent creates a Credit token.',
    deployBox: 'On Attack: You may give an Experience token to a unit. If you do, an opponent creates a Credit token.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
    printings: [
        { set: 'LAW', number: 6 },
    ],
});

// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 2b13e2595e3eac2f
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8365538125',
    title: 'C-3PO',
    subtitle: 'Human-Cyborg Relations',
    type: 'leader',
    unique: true,
    cost: 4,
    power: 1,
    hp: 6,
    arena: 'ground',
    aspects: ['cunning', 'heroism'],
    traits: ['droid', 'rebel'],
    keywords: [],
    text: 'Action [1 resource, Exhaust]: If you control an exhausted unit, exhaust a unit.',
    deployBox: 'On Attack: If you control another exhausted unit, you may exhaust a unit.',
    epicAction: 'Epic Action: If you control 4 or more resources, deploy this leader.',
    printings: [
        { set: 'SEC', number: 15 },
    ],
});

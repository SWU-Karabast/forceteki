// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: be5a088480a47072
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2334944054',
    title: 'Colonel Yularen',
    subtitle: 'This Is Why We Plan',
    type: 'leader',
    unique: true,
    cost: 5,
    power: 4,
    hp: 6,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['imperial', 'official'],
    keywords: [],
    text: 'Action [Exhaust]: Attack with a unit. Then, you may attack with another unit that costs less than it.',
    deployBox: 'When this unit completes an attack (and survives): You may attack with another unit that costs 4 or less.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'SEC', number: 6 },
    ],
});

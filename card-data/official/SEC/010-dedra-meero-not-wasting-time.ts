// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 095a961ca40c3548
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0955276339',
    title: 'Dedra Meero',
    subtitle: 'Not Wasting Time',
    type: 'leader',
    unique: true,
    cost: 4,
    power: 2,
    hp: 5,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['imperial', 'official'],
    keywords: ['raid'],
    text: 'Action [1 resource, Exhaust]: Choose an enemy unit. Its controller may deal 2 damage to it. If they don\'t, draw a card.',
    deployBox: 'While you have more cards in hand than an opponent, this unit gains Raid 2. (She gets +2/+0 while attacking.)',
    epicAction: 'Epic Action: If you control 4 or more resources, deploy this leader.',
    printings: [
        { set: 'SEC', number: 10 },
    ],
});

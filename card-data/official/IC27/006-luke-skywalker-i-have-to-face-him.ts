// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: faf967874ce2ffb8
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9304999994',
    title: 'Luke Skywalker',
    subtitle: 'I Have to Face Him',
    type: 'leader',
    unique: true,
    cost: 6,
    power: 4,
    hp: 6,
    arena: 'ground',
    aspects: ['aggression', 'heroism'],
    traits: ['force', 'jedi', 'rebel'],
    keywords: ['overwhelm'],
    text: 'Draw 2 more cards in your starting hand.',
    deployBox: 'Overwhelm (When attacking an enemy unit, deal excess damage to the opponent\'s base.)\nOn Attack: You may discard a card from your hand. If you do, this unit gets +2/+0 for this attack.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
    printings: [
        { set: 'IC27', number: 6 },
    ],
});

// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a3183926507c8e0b
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8709191884',
    title: 'Hunter',
    subtitle: 'Outcast Sergeant',
    type: 'leader',
    unique: true,
    cost: 7,
    power: 5,
    hp: 8,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['clone', 'fringe'],
    keywords: ['overwhelm'],
    text: 'Action [1 resource, Exhaust]: Reveal a resource you control. If it shares a name with a friendly Cunning unit, return the resource to its owner\'s hand and resource the top card of your deck.',
    deployBox: 'Overwhelm\nOn Attack: You may reveal a resource you control. If it shares a name with a friendly Cunning unit, return the resource to its owner\'s hand and resource the top card of your deck.',
    epicAction: 'Epic Action: If you control 7 or more resources, deploy this leader.',
    printings: [
        { set: 'SHD', number: 9 },
    ],
});

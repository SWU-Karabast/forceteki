// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 8dac7844bd1ce962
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
    text: 'Action [1 resource, Exhaust]: Reveal a resource you control. If it shares a name with a friendly unique unit, return the resource to its owner\'s hand and put the top card of your deck into play as a resource.',
    deployBox: 'Overwhelm\nOn Attack: You may reveal a resource you control. If it shares a name with a friendly unique unit, return the resource to its owner’s hand and put the top card of your deck into play as a resource.',
    epicAction: 'Epic Action: If you control 7 or more resources, deploy this leader.',
    printings: [
        { set: 'SHD', number: 9 },
    ],
});

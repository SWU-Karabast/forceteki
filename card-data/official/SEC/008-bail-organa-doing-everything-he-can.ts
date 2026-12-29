// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a3e60945a7b78e0c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3016542990',
    title: 'Bail Organa',
    subtitle: 'Doing Everything He Can',
    type: 'leader',
    unique: true,
    cost: 4,
    power: 3,
    hp: 3,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['official', 'republic'],
    keywords: [],
    text: 'Action [1 resource, Exhaust]: If a friendly unit was defeated this phase, return a friendly resource to its owner\'s hand. If you do, put the top card of your deck into play as a resource.',
    deployBox: 'When you play a card from your resources: Heal 1 damage from your base.',
    epicAction: 'Action [Exhaust, discard 2 cards from your hand]: If you control 4 or more resources, deploy this leader.',
    printings: [
        { set: 'SEC', number: 8 },
    ],
});

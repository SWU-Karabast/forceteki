// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 17772525d8588d5e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5954056864',
    title: 'Han Solo',
    subtitle: 'Audacious Smuggler',
    type: 'leader',
    unique: true,
    cost: 6,
    power: 4,
    hp: 6,
    arena: 'ground',
    aspects: ['cunning', 'heroism'],
    traits: ['underworld'],
    keywords: [],
    text: 'Action [exhaust]: Put a card from your hand into play as a resource and ready it. At the start of the next action phase, defeat a resource you control.',
    deployBox: 'On Attack: Put the top card of your deck into play as a resource and ready it. At the start of the next action phase, defeat a resource you control.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
    printings: [
        { set: 'SOR', number: 17 },
    ],
});

// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: d4b24373625c2b22
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4500960669',
    title: 'Jyn Erso',
    subtitle: 'Time to Fight',
    type: 'leader',
    unique: true,
    cost: 5,
    power: 3,
    hp: 6,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['rebel'],
    keywords: [],
    text: 'Action [1 resource, Exhaust]: If a friendly Rebel unit was defeated this phase, search the top 3 cards of your deck for a card and draw it. (Put the other cards on the bottom of your deck in a random order.)',
    deployBox: 'On Attack: If a friendly Rebel unit was defeated this phase, search the top 3 cards of your deck for a card and draw it.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'LAW', number: 5 },
    ],
});

// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: fb2f0931e44163be
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0316612761',
    title: 'Sabé',
    subtitle: 'Queen\'s Shadow',
    type: 'leader',
    unique: true,
    cost: 5,
    power: 3,
    hp: 6,
    arena: 'ground',
    aspects: ['cunning', 'heroism'],
    traits: ['naboo'],
    keywords: ['raid'],
    text: 'When a friendly unit deals combat damage to a base: You may exhaust this leader. If you do, look at the top 2 cards of the defending player\'s deck. Discard 1 of those cards. (Put the other back on top.)',
    deployBox: 'Raid 1\nWhen this unit deals combat damage to a base: Look at the defending player\'s hand. You may discard a card from it. If you do, that player draws a card.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'SEC', number: 17 },
    ],
});

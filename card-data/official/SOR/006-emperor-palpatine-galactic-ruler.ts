// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: c3440c62b8421ac9
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5784497124',
    title: 'Emperor Palpatine',
    subtitle: 'Galactic Ruler',
    type: 'leader',
    unique: true,
    cost: 8,
    power: 4,
    hp: 10,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['force', 'imperial', 'official', 'sith'],
    keywords: [],
    text: 'Action [1 resource, exhaust, defeat a friendly unit]: Deal 1 damage to a unit and draw a card.',
    deployBox: 'When Deployed: Take control of a damaged non-leader unit.\n\nOn Attack: You may defeat another friendly unit. If you do, deal 1 damage to a unit and draw a card.',
    epicAction: 'Epic Action: If you control 8 or more resources, deploy this leader.',
    printings: [
        { set: 'SOR', number: 6 },
    ],
});

// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: c0752146fd3665e1
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8647843496',
    title: 'Lando Calrissian',
    subtitle: 'Full Sabacc',
    type: 'leader',
    unique: true,
    cost: 6,
    power: 4,
    hp: 7,
    arena: 'ground',
    aspects: ['cunning', 'heroism'],
    traits: ['underworld'],
    keywords: [],
    text: 'Action [1 resource, Exhaust]: Choose an aspect, then discard a card from a deck. If it has the chosen aspect, create a Credit token.',
    deployBox: 'When Deployed: You may defeat a friendly Credit token. If you do, create 3 Credit tokens.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
    printings: [
        { set: 'LAW', number: 18 },
    ],
});

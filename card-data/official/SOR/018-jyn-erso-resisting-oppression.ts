// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 8de9ddbff94ee646
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8244682354',
    title: 'Jyn Erso',
    subtitle: 'Resisting Oppression',
    type: 'leader',
    unique: true,
    cost: 6,
    power: 4,
    hp: 7,
    arena: 'ground',
    aspects: ['cunning', 'heroism'],
    traits: ['rebel'],
    keywords: [],
    text: 'Action [Exhaust]: Attack with a unit. The defending unit gets -1/-0 for this attack.',
    deployBox: 'While a friendly unit is attacking, the defending unit gets -1/-0.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
    printings: [
        { set: 'SOR', number: 18 },
    ],
});

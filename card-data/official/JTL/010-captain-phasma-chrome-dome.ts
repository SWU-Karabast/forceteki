// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: d2049212c7cc6706
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3132453342',
    title: 'Captain Phasma',
    subtitle: 'Chrome Dome',
    translatedTitles: { es: 'Capitana Phasma', fr: 'Capitaine Phasma', it: 'Capitano Phasma' },
    type: 'leader',
    unique: true,
    cost: 5,
    power: 4,
    hp: 6,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['first order', 'trooper'],
    keywords: [],
    text: 'Action [Exhaust]: If you played a First Order card this phase, deal 1 damage to a base.',
    deployBox: 'On Attack: If you played another First Order card this phase, you may deal 1 damage to a unit. If you do, deal 1 damage to a base.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'JTL', number: 10 },
    ],
});

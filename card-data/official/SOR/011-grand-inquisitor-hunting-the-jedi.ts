// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f1f17458a0e55e56
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7911083239',
    title: 'Grand Inquisitor',
    subtitle: 'Hunting the Jedi',
    translatedTitles: { de: 'Großinquisitor', es: 'Gran Inquisidor', fr: 'Grand Inquisiteur', it: 'Grande Inquisitore' },
    type: 'leader',
    unique: true,
    cost: 6,
    power: 3,
    hp: 6,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['force', 'imperial', 'inquisitor'],
    keywords: [],
    text: 'Action [Exhaust]: Deal 2 damage to a friendly unit with 3 or less power and ready it.',
    deployBox: 'On Attack: You may deal 1 damage to another friendly unit with 3 or less power and ready it.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
    printings: [
        { set: 'SOR', number: 11 },
    ],
});

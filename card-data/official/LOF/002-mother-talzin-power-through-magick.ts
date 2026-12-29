// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 6c40078e9692120f
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2520636620',
    title: 'Mother Talzin',
    subtitle: 'Power Through Magick',
    translatedTitles: { de: 'Mutter Talzin', es: 'Madre Talzin', fr: 'Mère Talzin', it: 'Madre Talzin' },
    type: 'leader',
    unique: true,
    cost: 5,
    power: 3,
    hp: 7,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['force', 'night'],
    keywords: [],
    text: 'Action [Exhaust, use the Force (lose your Force token)]: Give a unit –1/–1 for this phase.',
    deployBox: 'On Attack: You may give a unit –1/–1 for this phase.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'LOF', number: 2 },
    ],
});

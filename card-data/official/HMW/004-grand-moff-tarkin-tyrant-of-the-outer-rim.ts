// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 6491667e8f9ca66b
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1535458352',
    title: 'Grand Moff Tarkin',
    subtitle: 'Tyrant of the Outer Rim',
    translatedTitles: { de: 'Großmoff Tarkin', es: 'Gran Moff Tarkin' },
    type: 'leader',
    unique: true,
    cost: 9,
    power: 2,
    hp: 12,
    arena: 'space',
    aspects: ['vigilance', 'villainy'],
    traits: ['imperial', 'official'],
    keywords: ['fortify'],
    text: 'Ignore the aspect penalties on upgrades with Fortify you play.',
    deployBox: 'Ignore the aspect penalties on upgrades with Fortify you play.\nWhen the regroup phase starts: You may defeat a base with 10 or less remaining HP.',
    epicAction: 'Epic Action: If you control 9 or more resources, deploy this leader.',
    printings: [
        { set: 'HMW', number: 4 },
    ],
});

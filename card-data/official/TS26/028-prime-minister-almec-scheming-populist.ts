// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: bd2a4ec0f7a6a5db
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8042667309',
    title: 'Prime Minister Almec',
    subtitle: 'Scheming Populist',
    translatedTitles: { de: 'Premierminister Almec', es: 'Primer ministro Almec', fr: 'Premier Ministre Almec', it: 'Primo Ministro Almec' },
    type: 'unit',
    unique: true,
    cost: 4,
    power: 2,
    hp: 4,
    arena: 'ground',
    aspects: ['command', 'cunning'],
    traits: ['mandalorian', 'official'],
    keywords: ['saboteur'],
    text: 'Saboteur (When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)\nWhen Played: Give a friendly unit +2/+2 for this phase. Exhaust each enemy unit in its arena with less power than it.',
    printings: [
        { set: 'TS26', number: 28 },
    ],
});

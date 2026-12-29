// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 0311f5c2e36cfd0c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3325398707',
    title: 'King Katuunko',
    subtitle: 'Great King of Toydaria',
    translatedTitles: { de: 'König Katuunko', es: 'Rey Katuunko', fr: 'Roi Katuunko', it: 'Re Katuunko' },
    type: 'unit',
    unique: true,
    cost: 2,
    power: 2,
    hp: 4,
    arena: 'ground',
    aspects: ['command', 'vigilance'],
    traits: ['official'],
    keywords: ['restore'],
    text: 'When Played: All units (including enemy units) gain Restore 1 for this phase.',
    printings: [
        { set: 'TS26', number: 16 },
    ],
});

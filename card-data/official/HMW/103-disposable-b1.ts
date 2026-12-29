// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 841846110015c5b4
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0054868207',
    title: 'Disposable B1',
    translatedTitles: { de: 'Entbehrlicher B1-Kampfdroide', es: 'B1 desechable', fr: 'B1 Sacrifiable', it: 'B1 Sacrificabile' },
    type: 'unit',
    cost: 1,
    power: 2,
    hp: 1,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['droid', 'separatist', 'trooper'],
    keywords: [],
    text: 'When Played: If another friendly unit entered play this phase (including leader and token units), draw a card.',
    printings: [
        { set: 'HMW', number: 103 },
    ],
});

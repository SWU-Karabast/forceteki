// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 0ce722399493a1cc
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3138552659',
    title: 'Homestead Militia',
    translatedTitles: { de: 'Siedler-Miliz', es: 'Milicia local', fr: 'Milice du Domaine', it: 'Milizia Rurale' },
    type: 'unit',
    cost: 3,
    power: 3,
    hp: 4,
    arena: 'ground',
    aspects: ['command'],
    traits: ['fringe', 'trooper'],
    keywords: ['sentinel'],
    text: 'While you control 6 or more resources, this unit gains Sentinel. (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'SOR', number: 113 },
        { set: 'JTL', number: 113 },
        { set: 'IC27', number: 90 },
    ],
});

// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: e3eaa8a3da3df01c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7504035101',
    title: 'Loth-Wolf',
    translatedTitles: { es: 'Lobo de Lothal', fr: 'Loth-Loup', it: 'Loth-Lupo' },
    type: 'unit',
    cost: 2,
    power: 3,
    hp: 3,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['creature'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)\nThis unit can\'t attack.',
    printings: [
        { set: 'LOF', number: 44 },
    ],
});

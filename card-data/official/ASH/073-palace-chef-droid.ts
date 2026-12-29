// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: eb89e71aa5b0e961
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0408293505',
    title: 'Palace Chef Droid',
    translatedTitles: { de: 'Palast-Kochdroide', es: 'Droide cocinero de palacio', fr: 'Droïde Cuisinier du Palais', it: 'Droide Cuoco del Palazzo' },
    type: 'unit',
    cost: 2,
    power: 0,
    hp: 3,
    arena: 'ground',
    aspects: ['vigilance'],
    traits: ['droid', 'underworld'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)\nThis unit gets +2/+0 while defending.',
    printings: [
        { set: 'ASH', number: 73 },
    ],
});

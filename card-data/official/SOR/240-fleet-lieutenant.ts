// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 0a47914fe0cfda39
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3038238423',
    title: 'Fleet Lieutenant',
    translatedTitles: { de: 'Lieutenant der Flotte', es: 'Teniente de la flota', fr: 'Lieutenant de Flotte', it: 'Tenente di Flotta' },
    type: 'unit',
    cost: 3,
    power: 3,
    hp: 3,
    arena: 'ground',
    aspects: ['heroism'],
    traits: ['rebel', 'trooper'],
    keywords: [],
    text: 'When Played: You may attack with a unit. If it\'s a REBEL unit, it gets +2/+0 for this attack.',
    printings: [
        { set: 'SOR', number: 240 },
    ],
});

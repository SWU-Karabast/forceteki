// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: deeb2d948b68cc21
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0102737248',
    title: 'Refugee of The Path',
    translatedTitles: { de: 'Flüchtling des Pfades', es: 'Refugiado de la Senda', fr: 'Réfugié du Passage', it: 'Rifugiato del Cammino' },
    type: 'unit',
    cost: 1,
    power: 0,
    hp: 3,
    arena: 'ground',
    aspects: ['heroism'],
    traits: ['force', 'fringe'],
    keywords: ['sentinel'],
    text: 'When Played: You may give a Shield token to a unit with Sentinel.',
    printings: [
        { set: 'LOF', number: 242 },
    ],
});

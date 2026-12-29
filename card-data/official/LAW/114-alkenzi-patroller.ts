// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: d4a2cb2a81724d9e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8560067936',
    title: 'Alkenzi Patroller',
    translatedTitles: { de: 'Alkenzi-Patrouille', es: 'Patrulla de Alkenzi', fr: 'Patrouilleur d\'Alkenzi', it: 'Pattugliatore di Alkenzi' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 1,
    arena: 'space',
    aspects: ['vigilance'],
    traits: ['fighter', 'imperial', 'vehicle'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'LAW', number: 114 },
    ],
});

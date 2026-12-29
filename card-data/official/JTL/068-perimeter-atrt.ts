// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 50e24afe5e9e1b52
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9056204789',
    title: 'Perimeter AT-RT',
    translatedTitles: { de: 'AT-RT auf Sicherungspatrouille', es: 'Vigía en AT-RT', fr: 'TL-TT Périmétrique', it: 'AT-RT Perimetrale' },
    type: 'unit',
    cost: 4,
    power: 3,
    hp: 5,
    arena: 'ground',
    aspects: ['vigilance'],
    traits: ['republic', 'vehicle', 'walker'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'JTL', number: 68 },
    ],
});

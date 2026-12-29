// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: ebadd06b63a6007e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9702250295',
    title: 'Cloud City Wing Guard',
    translatedTitles: { de: 'Wolkenstadt-Sicherheitskraft', es: 'Guardia Alada de la Ciudad de las Nubes', fr: 'Garde de la Cité des Nuages', it: 'Guardia di Sicurezza di Cloud City' },
    type: 'unit',
    cost: 3,
    power: 2,
    hp: 4,
    arena: 'ground',
    aspects: ['vigilance'],
    traits: ['fringe', 'trooper'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'SOR', number: 63 },
    ],
});

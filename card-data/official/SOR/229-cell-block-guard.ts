// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: bcbbb793363774e3
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2524528997',
    title: 'Cell Block Guard',
    translatedTitles: { de: 'Inhaftierungsblock-Wache', es: 'Guardia de bloque de celdas', fr: 'Garde du Bloc de Détention', it: 'Guardia dell\'Area di Detenzione' },
    type: 'unit',
    cost: 3,
    power: 3,
    hp: 3,
    arena: 'ground',
    aspects: ['villainy'],
    traits: ['imperial', 'trooper'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'SOR', number: 229 },
        { set: 'SHD', number: 238 },
    ],
});

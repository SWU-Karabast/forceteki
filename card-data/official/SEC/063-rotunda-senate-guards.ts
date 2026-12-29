// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 4197700cd1d5e9e3
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9206238000',
    title: 'Rotunda Senate Guards',
    translatedTitles: { de: 'Wachen der Senatsrotunde', es: 'Comandos de la Cámara del Senado', fr: 'Gardes de la Rotonde du Sénat', it: 'Corpi Speciali del Senato' },
    type: 'unit',
    cost: 4,
    power: 4,
    hp: 5,
    arena: 'ground',
    aspects: ['vigilance'],
    traits: ['republic', 'trooper'],
    keywords: ['sentinel'],
    text: 'While this unit is undamaged, it gains Sentinel. (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'SEC', number: 63 },
        { set: 'IC27', number: 50 },
    ],
});

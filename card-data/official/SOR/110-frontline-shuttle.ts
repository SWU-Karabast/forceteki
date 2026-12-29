// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 61ea2e7581966a4d
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2471223947',
    title: 'Frontline Shuttle',
    translatedTitles: { de: 'Raumfähre an der Front', es: 'Lanzadera de primera línea', fr: 'Navette en Première Ligne', it: 'Navetta da Prima Linea' },
    type: 'unit',
    cost: 2,
    power: 1,
    hp: 3,
    arena: 'space',
    aspects: ['command'],
    traits: ['transport', 'vehicle'],
    keywords: [],
    text: 'Action [defeat this unit]: Attack with a unit, even if it\'s exhausted. It can\'t attack bases for this attack.',
    printings: [
        { set: 'SOR', number: 110 },
    ],
});

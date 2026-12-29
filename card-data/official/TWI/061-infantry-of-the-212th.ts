// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 5a090d475ab77d5a
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4179773207',
    title: 'Infantry of the 212th',
    translatedTitles: { de: 'Infanterie des 212.', es: 'Infantería del 212', fr: 'Infanterie du 212e', it: 'Fanteria del 212°' },
    type: 'unit',
    cost: 3,
    power: 2,
    hp: 4,
    arena: 'ground',
    aspects: ['vigilance'],
    traits: ['clone', 'republic', 'trooper'],
    keywords: ['coordinate', 'sentinel'],
    text: 'Coordinate — Sentinel (Gain this keyword while you control 3 or more units. Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'TWI', number: 61 },
    ],
});

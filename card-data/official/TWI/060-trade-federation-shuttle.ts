// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: c3bb2d2ddbcdcbab
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8345985976',
    title: 'Trade Federation Shuttle',
    translatedTitles: { de: 'Fähre der Handelsföderation', es: 'Lanzadera de la Federación de Comercio', fr: 'Navette de la Fédération du Commerce', it: 'Navetta della Federazione dei Mercanti' },
    type: 'unit',
    cost: 3,
    power: 2,
    hp: 3,
    arena: 'space',
    aspects: ['vigilance'],
    traits: ['separatist', 'transport', 'vehicle'],
    keywords: [],
    text: 'When Played: If you control a damaged unit, create a Battle Droid token.',
    printings: [
        { set: 'TWI', number: 60 },
    ],
});

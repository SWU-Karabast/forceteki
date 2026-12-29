// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 15b6922ea6acff76
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5451377567',
    title: 'Banking Clan Shuttle',
    translatedTitles: { de: 'Shuttle des Bankenclans', es: 'Lanzadera del Clan Bancario', fr: 'Navette du Clan Bancaire', it: 'Navetta del Clan Bancario' },
    type: 'unit',
    cost: 3,
    power: 3,
    hp: 3,
    arena: 'space',
    aspects: ['cunning', 'villainy'],
    traits: ['separatist', 'transport', 'vehicle'],
    keywords: ['hidden'],
    text: 'Hidden (This unit can\'t be attacked if it was played this phase.)',
    printings: [
        { set: 'LOF', number: 181 },
        { set: 'IC27', number: 141 },
    ],
});

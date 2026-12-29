// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a4ed28c1e20dfe0e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4512764429',
    title: 'Sanctioner\'s Shuttle',
    translatedTitles: { de: 'Fähre des Sanktionsbeauftragten', es: 'Lanzadera de sancionador', fr: 'Navette du Sanctionneur', it: 'Navetta Sanzionatrice' },
    type: 'unit',
    cost: 3,
    power: 2,
    hp: 3,
    arena: 'space',
    aspects: ['cunning'],
    traits: ['republic', 'transport', 'vehicle'],
    keywords: ['coordinate'],
    text: 'Coordinate — When Played: This unit captures an enemy non-leader unit that costs 3 or less. (Gain this ability while you control 3 or more units, including this one.)',
    printings: [
        { set: 'TWI', number: 213 },
    ],
});

// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: c9c8db07b0e85b8f
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8098293047',
    title: 'Occupier Siege Tank',
    translatedTitles: { de: 'Besatzer-Belagerungspanzer', es: 'Tanque de asedio Ocupador', fr: 'Char de Siège Occupier', it: 'Carro d\'Assedio Occupier' },
    type: 'unit',
    cost: 5,
    power: 5,
    hp: 4,
    arena: 'ground',
    aspects: ['aggression'],
    traits: ['imperial', 'tank', 'vehicle'],
    keywords: ['grit'],
    text: 'Grit (This unit gets +1/+0 for each damage on it.)',
    printings: [
        { set: 'SOR', number: 165 },
        { set: 'JTL', number: 167 },
    ],
});

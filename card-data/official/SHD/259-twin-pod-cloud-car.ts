// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 4c7c1b874fa1ed07
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6870437193',
    title: 'Twin Pod Cloud Car',
    translatedTitles: { de: 'Doppelkanzel-Wolkenwagen', es: 'Coche de las nubes biplaza', fr: 'Voiture des Nuages à Double Nacelle', it: 'Cloud Car Biposto' },
    type: 'unit',
    cost: 3,
    power: 2,
    hp: 2,
    arena: 'space',
    aspects: [],
    traits: ['fighter', 'fringe', 'vehicle'],
    keywords: ['restore'],
    text: 'Restore 2 (When this unit attacks, heal 2 damage from your base.)',
    printings: [
        { set: 'SHD', number: 259 },
    ],
});

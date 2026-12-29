// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: acabfc392d86de25
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4327133297',
    title: 'Moisture Farmer',
    translatedTitles: { de: 'Feuchtfarmerin', es: 'Granjera de humedad', fr: 'Fermière d\'Humidité', it: 'Estrattrice di Umidità' },
    type: 'unit',
    cost: 1,
    power: 0,
    hp: 4,
    arena: 'ground',
    aspects: ['vigilance'],
    traits: ['fringe'],
    keywords: ['restore'],
    text: 'Restore 2 (When this unit attacks, heal 2 damage from your base.)',
    printings: [
        { set: 'SHD', number: 55 },
        { set: 'IC27', number: 47 },
    ],
});

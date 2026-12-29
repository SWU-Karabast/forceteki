// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a826de8b672e3e92
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3786602643',
    title: 'House Kast Soldier',
    translatedTitles: { de: 'Soldatin vom Haus Kast', es: 'Soldado de la casa Kast', fr: 'Soldat de la Maison Kast', it: 'Soldata di Casa Kast' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 3,
    arena: 'ground',
    aspects: ['aggression'],
    traits: ['mandalorian', 'trooper'],
    keywords: ['saboteur'],
    text: 'Saboteur (When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)',
    printings: [
        { set: 'SHD', number: 162 },
    ],
});

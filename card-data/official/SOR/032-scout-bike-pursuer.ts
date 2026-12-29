// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: c7fd3b4d3206e95c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9633997311',
    title: 'Scout Bike Pursuer',
    translatedTitles: { de: 'Scoutschlitten-Verfolger', es: 'Soldado explorador motorizado', fr: 'Poursuivant en Motojet', it: 'Scout Bike Inseguitrice' },
    type: 'unit',
    cost: 2,
    power: 1,
    hp: 4,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['imperial', 'trooper'],
    keywords: ['grit'],
    text: 'Grit (This unit gets +1/+0 for each damage on it.)',
    printings: [
        { set: 'SOR', number: 32 },
    ],
});

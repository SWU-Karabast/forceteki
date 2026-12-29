// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 082a5745586631f2
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8248876187',
    title: 'Bunker Defender',
    translatedTitles: { de: 'Verteidiger des Bunkers', es: 'Defensor del búnker', fr: 'Défenseur du Bunker', it: 'Difensore del Bunker' },
    type: 'unit',
    cost: 1,
    power: 2,
    hp: 1,
    arena: 'ground',
    aspects: ['command'],
    traits: ['imperial', 'trooper'],
    keywords: ['sentinel'],
    text: 'While you control a Vehicle unit, this unit gains Sentinel. (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'JTL', number: 107 },
    ],
});

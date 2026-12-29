// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 33336a53f18e3257
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5264521057',
    title: 'Wilderness Fighter',
    translatedTitles: { de: 'Wildniskämpfer', es: 'Combatiente de entornos hostiles', fr: 'Combattant des Étendues Sauvages', it: 'Esperto di Ambienti Estremi' },
    type: 'unit',
    cost: 3,
    power: 2,
    hp: 4,
    arena: 'ground',
    aspects: ['vigilance'],
    traits: ['trooper'],
    keywords: ['shielded'],
    text: 'Shielded (When you play this unit, give a Shield token to it.)',
    printings: [
        { set: 'SOR', number: 64 },
    ],
});

// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 26b34d3bf805f665
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5932264704',
    title: 'Republic War Walker',
    translatedTitles: { de: 'Kampfläufer der Republik', es: 'Andador de guerra de la República', fr: 'Marcheur de Guerre de la République', it: 'Camminatore da Guerra della Repubblica' },
    type: 'unit',
    cost: 6,
    power: 7,
    hp: 6,
    arena: 'ground',
    aspects: ['aggression'],
    traits: ['republic', 'vehicle', 'walker'],
    keywords: ['overwhelm'],
    text: 'Overwhelm (When attacking an enemy unit, deal excess damage to the opponent\'s base.)',
    printings: [
        { set: 'SEC', number: 173 },
    ],
});

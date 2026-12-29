// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 5e278dda839cd561
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4904808825',
    title: 'Beach Patrol AT-ACT',
    translatedTitles: { de: 'AT-ACT auf Strandpatrouille', es: 'AT-ACT de patrulla costera', fr: 'TCB-TT de Patrouille Côtière', it: 'AT-ACT di Pattuglia Costiera' },
    type: 'unit',
    cost: 8,
    power: 8,
    hp: 9,
    arena: 'ground',
    aspects: ['command'],
    traits: ['imperial', 'vehicle', 'walker'],
    keywords: ['overwhelm'],
    text: 'Overwhelm (When attacking an enemy unit, deal excess damage to the opponent\'s base.)',
    printings: [
        { set: 'LAW', number: 162 },
    ],
});

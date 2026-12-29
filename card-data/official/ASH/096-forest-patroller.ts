// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: ee4bc58ec33b72d2
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0538592539',
    title: 'Forest Patroller',
    translatedTitles: { de: 'Wald-Patrouille', es: 'Patrulla del bosque', fr: 'Patrouilleur en Forêt', it: 'Pattugliatore Forestale' },
    type: 'unit',
    cost: 3,
    power: 3,
    hp: 4,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['imperial', 'trooper'],
    keywords: ['overwhelm', 'restore'],
    text: 'Overwhelm (When attacking an enemy unit, deal excess damage to the opponent\'s base.)\nRestore 1 (When this unit attacks, heal 1 damage from your base.)',
    printings: [
        { set: 'ASH', number: 96 },
    ],
});

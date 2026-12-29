// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 2dd763c325d0ead9
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1017822723',
    title: 'Rogue Operative',
    translatedTitles: { de: 'Abtrünnige Agentin', es: 'Agente independiente', fr: 'Agent Rogue', it: 'Agente Solitaria' },
    type: 'unit',
    cost: 3,
    power: 2,
    hp: 4,
    arena: 'ground',
    aspects: ['cunning', 'heroism'],
    traits: ['rebel', 'trooper'],
    keywords: ['raid', 'saboteur'],
    text: 'Saboteur (When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)\nRaid 2 (This unit gets +2/+0 while attacking.)',
    printings: [
        { set: 'SOR', number: 194 },
    ],
});

// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f3ec461d4d6c249c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8640210306',
    title: 'Advanced Recon Commando',
    translatedTitles: { de: 'ARC-Soldat', es: 'Comando avanzado de reconocimiento', fr: 'Commando de Reconnaissance Avancée', it: 'Soldato ARC' },
    type: 'unit',
    cost: 3,
    power: 4,
    hp: 3,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['clone', 'republic', 'trooper'],
    keywords: ['overwhelm'],
    text: 'Overwhelm (When attacking an enemy unit, deal excess damage to the opponent\'s base.)',
    printings: [
        { set: 'TWI', number: 93 },
        { set: 'IC27', number: 74 },
    ],
});

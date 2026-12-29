// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 2de05d5e79865d4f
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3347454174',
    title: 'Daro Commando',
    translatedTitles: { de: 'Daro-Kommandosoldat', es: 'Comando de Daro', fr: 'Commando de Daro', it: 'Commando di Daro' },
    type: 'unit',
    cost: 3,
    power: 3,
    hp: 4,
    arena: 'ground',
    aspects: ['command'],
    traits: ['clone', 'imperial', 'trooper'],
    keywords: ['overwhelm'],
    text: 'Overwhelm (When attacking an enemy unit, deal excess damage to the opponent\'s base.)',
    printings: [
        { set: 'SEC', number: 113 },
    ],
});

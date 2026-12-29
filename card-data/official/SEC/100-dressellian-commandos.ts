// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: bb9ad0f50c4b4750
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8826807979',
    title: 'Dressellian Commandos',
    translatedTitles: { de: 'Dressellianische Kommandoeinheit', es: 'Comando dresseliano', fr: 'Commandos Dresselliens', it: 'Commando Dresselliani' },
    type: 'unit',
    cost: 5,
    power: 4,
    hp: 5,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['rebel', 'trooper'],
    keywords: ['ambush', 'plot'],
    text: 'Ambush (When you play this unit, it may attack an enemy unit.)\nPlot (When you deploy a leader, you may play this card from your resources, paying its cost. Replace it with the top card of your deck.)',
    printings: [
        { set: 'SEC', number: 100 },
    ],
});

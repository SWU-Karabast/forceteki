// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 7740e546c969e522
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2649829005',
    title: 'Agent Kallus',
    subtitle: 'Seeking the Rebels',
    translatedTitles: { es: 'Agente Kallus', it: 'Agente Kallus' },
    type: 'unit',
    unique: true,
    cost: 5,
    power: 4,
    hp: 4,
    arena: 'ground',
    aspects: ['command'],
    traits: ['imperial', 'trooper'],
    keywords: ['ambush'],
    text: 'Ambush (When you play this unit, he may attack an enemy unit.)\nWhen another Cunning unit is defeated: You may draw a card. Use this ability only once each round.',
    printings: [
        { set: 'SOR', number: 115 },
    ],
});

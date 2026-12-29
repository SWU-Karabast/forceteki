// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: d5cc612fe1d58d12
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6032443673',
    title: 'Pathfinder Sergeant',
    translatedTitles: { de: 'Sergeant der Pfadfinder', es: 'Sargento de señalizadores', fr: 'Sergent Arpenteur', it: 'Sergente Apripista' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 3,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['rebel', 'trooper'],
    keywords: ['ambush', 'restore'],
    text: 'Ambush (When you play this unit, it may attack an enemy unit.)\nRestore 1 (When this unit attacks, heal 1 damage from your base.)',
    printings: [
        { set: 'ASH', number: 106 },
    ],
});

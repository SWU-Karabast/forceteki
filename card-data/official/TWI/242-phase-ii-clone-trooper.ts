// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 135db46630c8260a
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1988887369',
    title: 'Phase II Clone Trooper',
    translatedTitles: { de: 'Phase-II-Klontruppler', es: 'Soldado clon de fase II', fr: 'Soldat Clone de Phase II', it: 'Clone Soldato Fase II' },
    type: 'unit',
    cost: 3,
    power: 3,
    hp: 2,
    arena: 'ground',
    aspects: ['heroism'],
    traits: ['clone', 'republic', 'trooper'],
    keywords: ['ambush'],
    text: 'Ambush (When you play this unit, it may attack an enemy unit.)',
    printings: [
        { set: 'TWI', number: 242 },
    ],
});

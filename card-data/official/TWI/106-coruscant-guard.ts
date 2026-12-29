// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 04cf01212c03982d
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7380773849',
    title: 'Coruscant Guard',
    translatedTitles: { de: 'Gardist von Coruscant', es: 'Guardia de Coruscant', fr: 'Garde de Coruscant', it: 'Guardia di Coruscant' },
    type: 'unit',
    cost: 2,
    power: 3,
    hp: 2,
    arena: 'ground',
    aspects: ['command'],
    traits: ['clone', 'republic', 'trooper'],
    keywords: ['ambush', 'coordinate'],
    text: 'Coordinate — Ambush (Gain this keyword while you control 3 or more units, including this one. (When you play this unit, it may attack an enemy unit.)',
    printings: [
        { set: 'TWI', number: 106 },
    ],
});

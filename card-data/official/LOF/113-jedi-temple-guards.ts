// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 0c37992894fd7951
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6745607382',
    title: 'Jedi Temple Guards',
    translatedTitles: { de: 'Wächter des Jedi-Tempels', es: 'Guardias del Templo Jedi', fr: 'Gardes du Temple Jedi', it: 'Guardie del Tempio dei Jedi' },
    type: 'unit',
    cost: 4,
    power: 2,
    hp: 4,
    arena: 'ground',
    aspects: ['command'],
    traits: ['force', 'jedi'],
    keywords: ['ambush', 'restore'],
    text: 'Ambush (When you play this unit, it may attack an enemy unit.)\nRestore 2 (When this unit attacks, heal 2 damage from your base.)',
    printings: [
        { set: 'LOF', number: 113 },
    ],
});

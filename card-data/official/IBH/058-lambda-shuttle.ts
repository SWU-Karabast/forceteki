// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 15eed44e0c0a5048
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0008529481',
    title: 'Lambda Shuttle',
    translatedTitles: { de: 'Lambda-Shuttle', es: 'Lanzadera clase Lambda', fr: 'Navette Lambda', it: 'Navetta Lambda' },
    type: 'unit',
    cost: 4,
    power: 2,
    hp: 5,
    arena: 'space',
    aspects: ['vigilance'],
    traits: ['imperial', 'transport', 'vehicle'],
    keywords: ['restore'],
    text: 'Restore 1 (When this unit attacks, heal 1 damage from your base.)',
    printings: [
        { set: 'IBH', number: 58 },
    ],
});

// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: eb42c1795976c556
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5887691594',
    title: 'Magistrate\'s Scout',
    translatedTitles: { de: 'Scout der Magistratin', es: 'Explorador de la magistrada', fr: 'Éclaireur du Magistrat', it: 'Esploratore del Magistrato' },
    type: 'unit',
    cost: 3,
    power: 2,
    hp: 4,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['imperial', 'trooper'],
    keywords: ['restore'],
    text: 'Restore 2 (When this unit attacks, heal 2 damage from your base.)',
    printings: [
        { set: 'LOF', number: 32 },
        { set: 'IC27', number: 18 },
    ],
});

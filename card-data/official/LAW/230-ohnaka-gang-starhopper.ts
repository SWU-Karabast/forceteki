// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a1900c0eb684afe5
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0061646521',
    title: 'Ohnaka Gang Starhopper',
    translatedTitles: { de: 'Starhopper der Ohnaka-Bande', es: 'Saltador Estelar de la banda de Ohnaka', fr: 'Starhopper du Gang Ohnaka', it: 'Starhopper della Banda di Ohnaka' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 2,
    arena: 'space',
    aspects: ['cunning'],
    traits: ['fighter', 'underworld', 'vehicle'],
    keywords: ['saboteur'],
    text: 'Saboteur (When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)',
    printings: [
        { set: 'LAW', number: 230 },
    ],
});

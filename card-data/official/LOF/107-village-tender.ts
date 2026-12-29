// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a2dab8d7f0ad2709
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1978321046',
    title: 'Village Tender',
    translatedTitles: { de: 'Dorfheiler', es: 'Cuidador de la aldea', fr: 'Édile du Village', it: 'Curatore del Villaggio' },
    type: 'unit',
    cost: 1,
    power: 1,
    hp: 3,
    arena: 'ground',
    aspects: ['command'],
    traits: ['ewok'],
    keywords: ['hidden', 'restore'],
    text: 'Hidden (This unit can\'t be attacked if it was played this phase.)\nRestore 1 (When this unit attacks, heal 1 damage from your base.)',
    printings: [
        { set: 'LOF', number: 107 },
    ],
});

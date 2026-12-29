// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: d3524b509b999213
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9848866699',
    title: 'Remnant Official',
    translatedTitles: { de: 'Offizier der Reste des Imperiums', es: 'Oficial del Remanente', fr: 'Fonctionnaire Subsistant', it: 'Ufficiale dei Resti Imperiali' },
    type: 'unit',
    cost: 3,
    power: 3,
    hp: 3,
    arena: 'ground',
    aspects: ['vigilance'],
    traits: ['imperial', 'official'],
    keywords: ['restore'],
    text: 'Restore 2 (When this unit attacks, heal 2 damage from your base.)',
    printings: [
        { set: 'ASH', number: 76 },
    ],
});

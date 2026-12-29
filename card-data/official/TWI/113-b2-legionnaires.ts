// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 4e937cc4a1d3ed3b
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6330903136',
    title: 'B2 Legionnaires',
    translatedTitles: { de: 'B2-Legionäre', es: 'Legionarios B2', fr: 'Légionnaires B2', it: 'Legionari B2' },
    type: 'unit',
    cost: 5,
    power: 5,
    hp: 4,
    arena: 'ground',
    aspects: ['command'],
    traits: ['droid', 'separatist', 'trooper'],
    keywords: ['overwhelm', 'sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)\nOverwhelm (When attacking an enemy unit, deal excess damage to the opponent\'s base.)',
    printings: [
        { set: 'TWI', number: 113 },
    ],
});

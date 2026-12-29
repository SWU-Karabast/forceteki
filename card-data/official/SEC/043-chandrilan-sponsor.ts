// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 0bf00058f7430bb0
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2720042002',
    title: 'Chandrilan Sponsor',
    translatedTitles: { de: 'Chandrilanische Förderin', es: 'Inversora chandrilana', fr: 'Sponsor Chandrilan', it: 'Sostenitrice Chandrilana' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 3,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['official'],
    keywords: ['restore'],
    text: 'Restore 2 (When this unit attacks, heal 2 damage from your base.)',
    printings: [
        { set: 'SEC', number: 43 },
    ],
});

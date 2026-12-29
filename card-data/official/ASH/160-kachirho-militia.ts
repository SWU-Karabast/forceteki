// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b11b7515642fe947
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6989468664',
    title: 'Kachirho Militia',
    translatedTitles: { de: 'Kachirho-Miliz', es: 'Milicia de Kachirho', fr: 'Milice de Kachirho', it: 'Milizia di Kachirho' },
    type: 'unit',
    cost: 5,
    power: 4,
    hp: 6,
    arena: 'ground',
    aspects: ['aggression', 'heroism'],
    traits: ['trooper', 'wookiee'],
    keywords: ['hidden'],
    text: 'Hidden (This unit can\'t be attacked if it was played this phase.)\nWhen an enemy ground unit attacks your base: Ready this unit. Use this ability only once each round.',
    printings: [
        { set: 'ASH', number: 160 },
    ],
});

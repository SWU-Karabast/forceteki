// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 0aefac446ff433a0
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3333577035',
    title: 'Knobby White Ice Spider',
    translatedTitles: { de: 'Knotige Weiße Eis-Spinne', es: 'Araña nudosa blanca de los hielos', fr: 'Araignée des Glaces', it: 'Ragno Bianco dei Ghiacci Bitorzoluto' },
    type: 'unit',
    cost: 7,
    power: 5,
    hp: 7,
    arena: 'ground',
    aspects: ['aggression'],
    traits: ['creature'],
    keywords: ['hidden'],
    text: 'Hidden (This unit can\'t be attacked if it was played this phase.)\nWhen Played: For each enemy unit, give an Advantage token to this unit.',
    printings: [
        { set: 'ASH', number: 178 },
    ],
});

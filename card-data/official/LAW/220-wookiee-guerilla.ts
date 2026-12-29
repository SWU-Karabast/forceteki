// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 8c9210bac8bcb2ec
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3546778759',
    title: 'Wookiee Guerilla',
    translatedTitles: { de: 'Wookiee-Guerilla', es: 'Guerrillero wookiee', fr: 'Guérilla Wookie', it: 'Guerrigliero Wookiee' },
    type: 'unit',
    cost: 3,
    power: 2,
    hp: 4,
    arena: 'ground',
    aspects: ['cunning', 'heroism'],
    traits: ['trooper', 'wookiee'],
    keywords: ['hidden', 'raid'],
    text: 'Hidden (This unit can\'t be attacked if it was played this phase.)\nRaid 2 (This unit gets +2/+0 while attacking.)',
    printings: [
        { set: 'LAW', number: 220 },
    ],
});

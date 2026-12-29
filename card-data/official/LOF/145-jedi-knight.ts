// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 46e55d4792c43836
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5737712611',
    title: 'Jedi Knight',
    translatedTitles: { de: 'Jedi-Ritterin', es: 'Caballera jedi', fr: 'Chevalier Jedi', it: 'Cavaliera Jedi' },
    type: 'unit',
    cost: 3,
    power: 3,
    hp: 3,
    arena: 'ground',
    aspects: ['aggression', 'heroism'],
    traits: ['force', 'jedi'],
    keywords: [],
    text: 'When Played: If you have the initiative, deal 2 damage to an enemy ground unit.',
    printings: [
        { set: 'LOF', number: 145 },
        { set: 'IC27', number: 118 },
    ],
});

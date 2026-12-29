// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 45cc57d6068dbe5b
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3155214860',
    title: 'Loan Shark',
    translatedTitles: { de: 'Kredithai', es: 'Usurero', fr: 'Usurier', it: 'Strozzino' },
    type: 'unit',
    cost: 4,
    power: 2,
    hp: 5,
    arena: 'ground',
    aspects: ['cunning'],
    traits: ['official'],
    keywords: ['ambush', 'raid'],
    text: 'Ambush (When you play this unit, it may attack an enemy unit.)\nRaid 1 (This unit gets +1/+0 while attacking.)',
    printings: [
        { set: 'SEC', number: 222 },
    ],
});

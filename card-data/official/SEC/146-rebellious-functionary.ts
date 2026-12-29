// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 93a0b23e0215ca7f
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8185306798',
    title: 'Rebellious Functionary',
    translatedTitles: { de: 'Rebellische Funktionärin', es: 'Funcionaria insubordinada', fr: 'Fonctionnaire Rebelle', it: 'Funzionaria Insubordinata' },
    type: 'unit',
    cost: 1,
    power: 2,
    hp: 2,
    arena: 'ground',
    aspects: ['aggression', 'heroism'],
    traits: ['official', 'rebel'],
    keywords: ['hidden'],
    text: 'Hidden (This unit can\'t be attacked if it was played this phase.)',
    printings: [
        { set: 'SEC', number: 146 },
        { set: 'IC27', number: 112 },
    ],
});

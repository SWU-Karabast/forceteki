// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a6cbe964b669618a
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6703132790',
    title: 'Two-Faced Troig',
    translatedTitles: { de: 'Doppelzüngiger Troig', es: 'Troig hipócrita', fr: 'Troig à Deux Têtes', it: 'Troig Bicefalo' },
    type: 'unit',
    cost: 3,
    power: 2,
    hp: 4,
    arena: 'ground',
    aspects: ['cunning', 'vigilance'],
    traits: ['underworld'],
    keywords: ['sentinel'],
    text: 'Sentinel\nWhen Played: You may have an opponent take control of this unit. If you do, create 2 Credit tokens.',
    printings: [
        { set: 'LAW', number: 92 },
    ],
});

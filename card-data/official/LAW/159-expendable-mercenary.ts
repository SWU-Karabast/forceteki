// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: afd82193bfb74f05
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6434969978',
    title: 'Expendable Mercenary',
    translatedTitles: { de: 'Entbehrlicher Söldner', es: 'Mercenario prescindible', fr: 'Mercenaire Sacrifiable', it: 'Mercenario Sacrificabile' },
    type: 'unit',
    cost: 4,
    power: 3,
    hp: 3,
    arena: 'ground',
    aspects: ['command'],
    traits: ['bounty hunter', 'underworld'],
    keywords: [],
    text: 'When Defeated: You may resource this unit from its owner\'s discard pile.',
    printings: [
        { set: 'LAW', number: 159 },
    ],
});

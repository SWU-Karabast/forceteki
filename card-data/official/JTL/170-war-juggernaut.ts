// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b749b424d3edb1d2
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4203363893',
    title: 'War Juggernaut',
    translatedTitles: { de: 'Juggernaut-Kampfpanzer', es: 'Juggernaut de guerra', fr: 'Juggernaut de Guerre', it: 'Juggernaut da Guerra' },
    type: 'unit',
    cost: 6,
    power: 3,
    hp: 7,
    arena: 'ground',
    aspects: ['aggression'],
    traits: ['republic', 'tank', 'vehicle'],
    keywords: [],
    text: 'This unit gets +1/+0 for each damaged unit.\nWhen Played: Deal 1 damage to each of any number of units.',
    printings: [
        { set: 'JTL', number: 170 },
    ],
});

// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b17bb92ec9b67153
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1087522061',
    title: 'AT-DP Occupier',
    translatedTitles: { de: 'AT-DP-Besatzer', es: 'AT-DP de ocupación', fr: 'CD-TT d\'Occupation', it: 'AT-DP da Occupazione' },
    type: 'unit',
    cost: 4,
    power: 3,
    hp: 4,
    arena: 'ground',
    aspects: ['aggression'],
    traits: ['imperial', 'vehicle', 'walker'],
    keywords: ['overwhelm'],
    text: 'This unit costs 1 resource less to play for each damaged ground unit.\nOverwhelm (When attacking an enemy unit, deal excess damage to the opponent\'s base.)',
    printings: [
        { set: 'JTL', number: 163 },
    ],
});

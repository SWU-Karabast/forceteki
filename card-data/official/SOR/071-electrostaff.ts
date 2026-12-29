// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: efdd8af059e327c6
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1323728003',
    title: 'Electrostaff',
    translatedTitles: { de: 'Elektrostab', es: 'Bastón de energía', fr: 'Bâton Électrostatique', it: 'Elettroasta' },
    type: 'upgrade',
    cost: 2,
    power: 0,
    hp: 0,
    aspects: ['vigilance'],
    traits: ['item', 'weapon'],
    keywords: [],
    text: 'Attach to a non-VEHICLE unit.\nWhile attached unit is defending, the attacker gets –1/–0.',
    printings: [
        { set: 'SOR', number: 71 },
    ],
});

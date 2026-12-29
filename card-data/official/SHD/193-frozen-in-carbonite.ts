// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: bffc5f75df27941c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7718080954',
    title: 'Frozen in Carbonite',
    translatedTitles: { de: 'In Karbonit eingefroren', es: 'Congelado en carbonita', fr: 'Congélation carbonique', it: 'Congelato nella Grafite' },
    type: 'upgrade',
    cost: 3,
    power: 0,
    hp: 0,
    aspects: ['cunning', 'villainy'],
    traits: ['condition'],
    keywords: [],
    text: 'Attach to a non-leader unit.\nAttached unit can\'t ready.\nWhen Played: Exhaust attached unit.',
    printings: [
        { set: 'SHD', number: 193 },
        { set: 'IC27', number: 150 },
    ],
});

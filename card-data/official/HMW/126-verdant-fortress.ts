// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 35b7bf154af9396c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5665291544',
    title: 'Verdant Fortress',
    translatedTitles: { de: 'Waldfestung', es: 'Fortaleza en la espesura', fr: 'Forteresse Verdoyante', it: 'Fortezza Verdeggiante' },
    type: 'upgrade',
    cost: 2,
    power: 0,
    hp: 0,
    aspects: ['command', 'heroism'],
    traits: ['fortification'],
    keywords: ['fortify', 'raid'],
    text: 'Fortify (Attach this to your base, not a unit.)\nAttached base gains: “Friendly units gain Raid 1. (They get +1/+0 while attacking.)”',
    printings: [
        { set: 'HMW', number: 126 },
    ],
});

// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f4d74ed0e396a4fb
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8622909461',
    title: 'Dark Sanctum',
    translatedTitles: { de: 'Dunkles Heiligtum', es: 'Santuario oscuro', fr: 'Temple Noir', it: 'Sanctum Oscuro' },
    type: 'upgrade',
    cost: 3,
    power: 0,
    hp: 0,
    aspects: ['vigilance', 'villainy'],
    traits: ['fortification'],
    keywords: ['fortify'],
    text: 'Fortify (Attach this to your base, not a unit.)\nAttached base gains: “When the regroup phase starts: Draw a card and deal 2 damage to this base.”',
    printings: [
        { set: 'HMW', number: 70 },
    ],
});

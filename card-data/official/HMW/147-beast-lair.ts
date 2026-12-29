// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: e7aafd6df7745c2e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1444437999',
    title: 'Beast Lair',
    translatedTitles: { de: 'Bestiennest', es: 'Cubil de bestias', fr: 'Tanière de la Bête', it: 'Covo di Bestie' },
    type: 'upgrade',
    cost: 2,
    power: 0,
    hp: 0,
    aspects: ['command'],
    traits: ['fortification'],
    keywords: ['fortify'],
    text: 'Fortify (Attach this to your base, not a unit.)\nAttached base gains: “When the action phase starts: You may discard a card from your hand. If you do, create a Beast token.”',
    printings: [
        { set: 'HMW', number: 147 },
    ],
});

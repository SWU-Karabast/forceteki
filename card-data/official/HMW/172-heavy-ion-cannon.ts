// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 6018d867a1f25bf8
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5341831883',
    title: 'Heavy Ion Cannon',
    translatedTitles: { de: 'Schwere Ionenkanone', es: 'Cañón de iones pesado', fr: 'Canon Ionique Lourd', it: 'Cannone Ionico Pesante' },
    type: 'upgrade',
    cost: 3,
    power: 0,
    hp: 0,
    aspects: ['aggression', 'heroism'],
    traits: ['fortification'],
    keywords: ['fortify'],
    text: 'Fortify (Attach this to your base, not a unit.)\nWhen Played: Draw a card.\nAttached base gains: “Action [discard a card from your hand]: Deal 2 damage to a unit. Use this ability only once each phase.”',
    printings: [
        { set: 'HMW', number: 172 },
    ],
});

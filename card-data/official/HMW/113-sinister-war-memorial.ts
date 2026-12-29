// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 5a658762769ccc82
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3798257647',
    title: 'Sinister War Memorial',
    translatedTitles: { de: 'Düsteres Kriegerdenkmal', es: 'Monumento de guerra siniestro', fr: 'Monument aux Morts Lugubre', it: 'Monumento ai Caduti Sinistro' },
    type: 'upgrade',
    cost: 2,
    power: 0,
    hp: 0,
    aspects: ['command', 'villainy'],
    traits: ['fortification'],
    keywords: ['fortify'],
    text: 'Fortify (Attach this to your base, not a unit.)\nAttached base gains: “When a friendly unit is defeated: Heal 1 damage from this base.”',
    printings: [
        { set: 'HMW', number: 113 },
    ],
});

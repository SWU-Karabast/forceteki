// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: aab155f734c76aee
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1230090573',
    title: 'Military Academy',
    translatedTitles: { de: 'Militärakademie', es: 'Academia militar', fr: 'Académie Militaire', it: 'Accademia Militare' },
    type: 'upgrade',
    cost: 1,
    power: 0,
    hp: 0,
    aspects: ['command', 'villainy'],
    traits: ['fortification'],
    keywords: ['fortify', 'overwhelm'],
    text: 'Fortify (Attach this to your base, not a unit.)\nAttached base gains: “Friendly units gain Overwhelm. (When attacking an enemy unit, deal excess damage to the opponent\'s base.)”',
    printings: [
        { set: 'HMW', number: 112 },
    ],
});

// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 6476854d965098e5
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4289478789',
    title: 'Insurgent Camp',
    translatedTitles: { de: 'Lager der Aufständischen', es: 'Campamento de insurgentes', fr: 'Camp d\'Insurgés', it: 'Accampamento dei Rivoltosi' },
    type: 'upgrade',
    cost: 1,
    power: 0,
    hp: 0,
    aspects: ['cunning', 'heroism'],
    traits: ['fortification'],
    keywords: ['fortify'],
    text: 'Fortify (Attach this to your base, not a unit.)\nWhen you play a unit with 3 or less power: You may defeat this upgrade. If you do, ready that unit.',
    printings: [
        { set: 'HMW', number: 216 },
    ],
});

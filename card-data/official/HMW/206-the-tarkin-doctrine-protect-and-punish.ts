// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a462e4d2d68ac73a
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3583020989',
    title: 'The Tarkin Doctrine',
    subtitle: 'Protect and Punish',
    translatedTitles: { de: 'Die Tarkin-Doktrin', es: 'La Doctrina Tarkin', fr: 'La Doctrine Tarkin', it: 'Dottrina Tarkin' },
    type: 'upgrade',
    unique: true,
    cost: 1,
    power: 0,
    hp: 0,
    aspects: ['cunning', 'villainy'],
    traits: ['law'],
    keywords: ['fortify'],
    text: 'Fortify (Attach this to your base, not a unit.)\nAttached base gains: “When you play a Fortification upgrade: Exhaust an enemy unit.”\nWhen Played: If you control Grand Moff Tarkin, give an enemy unit –3/–0 for this phase.',
    printings: [
        { set: 'HMW', number: 206 },
    ],
});

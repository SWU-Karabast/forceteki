// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f654382c5f1ab89e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0920001727',
    title: 'Landing Pad',
    translatedTitles: { de: 'Landeplattform', es: 'Plataforma de aterrizaje', fr: 'Plateforme d\'Atterrissage', it: 'Piattaforma di Atterraggio' },
    type: 'upgrade',
    cost: 3,
    power: 0,
    hp: 0,
    aspects: [],
    traits: ['fortification'],
    keywords: ['fortify'],
    text: 'Fortify (Attach this to your base, not a unit.)\nAttached base gains: “Friendly space units get +1/+0.”',
    printings: [
        { set: 'HMW', number: 271 },
    ],
});

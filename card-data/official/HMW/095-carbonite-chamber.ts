// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b6bdca111318e5a5
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2657420918',
    title: 'Carbonite Chamber',
    translatedTitles: { de: 'Karbonit-Gefrierkammer', es: 'Cámara de carbonita', fr: 'Chambre de Congélation Carbonique', it: 'Camera della Grafite' },
    type: 'upgrade',
    cost: 1,
    power: 0,
    hp: 0,
    aspects: ['vigilance'],
    traits: ['fortification'],
    keywords: ['fortify'],
    text: 'Fortify (Attach this to your base, not a unit.)\nAction [defeat this upgrade]: Choose a non‑Vehicle unit. It doesn\'t ready during the next regroup phase.',
    printings: [
        { set: 'HMW', number: 95 },
    ],
});

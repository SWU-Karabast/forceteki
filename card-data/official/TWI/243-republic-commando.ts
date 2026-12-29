// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: c3517c51b487360e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8187818742',
    title: 'Republic Commando',
    translatedTitles: { de: 'Kommando der Republik', es: 'Comando de la República', fr: 'Commando de la République', it: 'Commando della Repubblica' },
    type: 'unit',
    cost: 3,
    power: 2,
    hp: 5,
    arena: 'ground',
    aspects: ['heroism'],
    traits: ['clone', 'republic', 'trooper'],
    keywords: ['coordinate', 'saboteur'],
    text: 'Coordinate — Saboteur (Gain this keyword while you control 3 or more units. When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)',
    printings: [
        { set: 'TWI', number: 243 },
    ],
});

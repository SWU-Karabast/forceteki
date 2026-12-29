// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f8ee4f432f672e80
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7623376050',
    title: 'Wookiee Protector',
    translatedTitles: { de: 'Wookiee-Beschützer', es: 'Protector wookiee', fr: 'Protecteur Wookie', it: 'Protettore Wookiee' },
    type: 'unit',
    cost: 3,
    power: 3,
    hp: 4,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['wookiee'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'HMW', number: 75 },
    ],
});

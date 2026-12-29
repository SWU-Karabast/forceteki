// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 78b3a0bd446bad63
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4055046222',
    title: 'Stalwart Fleet Trooper',
    translatedTitles: { de: 'Getreuer Flottentruppler', es: 'Soldado de la Flota leal', fr: 'Vaillant Soldat de la Flotte', it: 'Soldato di Flotta Prode' },
    type: 'unit',
    cost: 3,
    power: 3,
    hp: 3,
    arena: 'ground',
    aspects: ['heroism'],
    traits: ['rebel', 'trooper'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'LAW', number: 254 },
    ],
});

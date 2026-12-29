// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 9720a16f6545ac67
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6912684909',
    title: 'Echo Base Defender',
    translatedTitles: { de: 'Verteidiger der Echo-Basis', es: 'Defensor de la Base Eco', fr: 'Défenseur de la Base Echo', it: 'Difensore della Base Echo' },
    type: 'unit',
    cost: 3,
    power: 4,
    hp: 3,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['rebel', 'trooper'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'SOR', number: 98 },
    ],
});

// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 7b53b6dfa2d159cf
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3613174521',
    title: 'Outer Rim Headhunter',
    translatedTitles: { de: 'Kopfjäger des Outer Rim', es: 'Cazacabezas del Borde Exterior', fr: 'Chasseur de Têtes de la Bordure Extérieure', it: 'Headhunter dell\'Orlo Esterno' },
    type: 'unit',
    cost: 2,
    power: 1,
    hp: 3,
    arena: 'space',
    aspects: ['cunning'],
    traits: ['fighter', 'fringe', 'vehicle'],
    keywords: ['raid'],
    text: 'Raid 1 (This unit gets +1/+0 while attacking.)\nOn Attack: If you control a leader unit, you may exhaust a non-leader unit.',
    printings: [
        { set: 'SOR', number: 208 },
    ],
});

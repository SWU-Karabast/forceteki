// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: bfbc8b890471696c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9966134941',
    title: 'Pelta Supply Frigate',
    translatedTitles: { de: 'Pelta-Versorgungsfregatte', es: 'Fragata nodriza clase Pelta', fr: 'Frégate de Ravitaillement Pelta', it: 'Fregata di Approvvigionamento Pelta' },
    type: 'unit',
    cost: 5,
    power: 3,
    hp: 6,
    arena: 'space',
    aspects: ['command', 'heroism'],
    traits: ['capital ship', 'republic', 'vehicle'],
    keywords: ['coordinate'],
    text: 'Coordinate — When Played: Create a Clone Trooper token. (Gain this ability while you control 3 or more units, including this one.)',
    printings: [
        { set: 'TWI', number: 95 },
    ],
});

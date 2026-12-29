// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: e3d3c136a98a17a0
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8919416985',
    title: 'Outspoken Representative',
    translatedTitles: { de: 'Unverblümte Abgeordnete', es: 'Representante franca', fr: 'Déléguée Véhémente', it: 'Rappresentante Schietta' },
    type: 'unit',
    cost: 2,
    power: 0,
    hp: 3,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['official', 'republic'],
    keywords: ['sentinel'],
    text: 'While you control another Republic unit, this unit gains Sentinel. (Enemy units in this arena must attack a Sentinel when they attack you.)\nWhen Defeated: Create a Clone Trooper token.',
    printings: [
        { set: 'TWI', number: 43 },
    ],
});

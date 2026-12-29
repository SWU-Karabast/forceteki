// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: bed7c5abd69c580e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8170738715',
    title: 'Hunter For Hire',
    translatedTitles: { de: 'Freischaffender Jäger', es: 'Cazador a sueldo', fr: 'Chasseur à Louer', it: 'Cacciatore su Commissione' },
    type: 'unit',
    cost: 3,
    power: 4,
    hp: 4,
    arena: 'ground',
    aspects: ['command'],
    traits: ['bounty hunter', 'underworld'],
    keywords: [],
    text: 'Action [defeat a friendly Credit token]: Take control of this unit. Any player may use this ability.',
    printings: [
        { set: 'LAW', number: 156 },
    ],
});

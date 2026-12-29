// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 41c445f4b0735a3e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5335160564',
    title: 'Guerilla Attack Pod',
    translatedTitles: { de: 'Guerilla-Angriffspod', es: 'AT-AP de guerrilla', fr: 'Nacelle d\'Attaque de la Guérilla', it: 'Unità di Attacco da Guerriglia' },
    type: 'unit',
    cost: 6,
    power: 4,
    hp: 6,
    arena: 'ground',
    aspects: ['aggression', 'heroism'],
    traits: ['rebel', 'vehicle', 'walker'],
    keywords: ['grit'],
    text: 'Grit (This unit gets +1/+0 for each damage on it.)\nWhen Played: If a base has 15 or more damage on it, ready this unit.',
    printings: [
        { set: 'SOR', number: 148 },
    ],
});

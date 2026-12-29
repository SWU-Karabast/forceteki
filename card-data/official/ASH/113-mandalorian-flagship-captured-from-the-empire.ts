// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: d641d1fa846fae78
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7405707601',
    title: 'Mandalorian Flagship',
    subtitle: 'Captured from the Empire',
    translatedTitles: { de: 'Mandalorianisches Flaggschiff', es: 'Nave insignia mandaloriana', fr: 'Vaisseau Amiral Mandalorien', it: 'Ammiraglia Mandaloriana' },
    type: 'unit',
    unique: true,
    cost: 7,
    power: 4,
    hp: 8,
    arena: 'space',
    aspects: ['command', 'heroism'],
    traits: ['capital ship', 'mandalorian', 'vehicle'],
    keywords: ['ambush'],
    text: 'While you control a leader unit, this unit gains Ambush. (When you play this unit, it may attack an enemy unit.)\nThis unit gets +1/+0 for each other friendly Mandalorian unit.',
    printings: [
        { set: 'ASH', number: 113 },
    ],
});

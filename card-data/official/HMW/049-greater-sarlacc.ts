// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b292d26d59cc2d3d
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2124614099',
    title: 'Greater Sarlacc',
    translatedTitles: { de: 'Großer Sarlacc', es: 'Gran sarlacc', fr: 'Immense Sarlacc', it: 'Grande Sarlacc' },
    type: 'unit',
    cost: 9,
    power: 9,
    hp: 8,
    arena: 'ground',
    aspects: ['command', 'cunning'],
    traits: ['creature'],
    keywords: ['overwhelm'],
    text: 'Overwhelm\nWhile playing this unit, you may defeat any number of ready resources you control. For each resource defeated this way, this unit costs 3 resources less to play.',
    printings: [
        { set: 'HMW', number: 49 },
    ],
});

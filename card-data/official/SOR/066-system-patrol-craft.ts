// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 76597c0f0b08008d
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7751685516',
    title: 'System Patrol Craft',
    type: 'unit',
    cost: 4,
    power: 3,
    hp: 4,
    arena: 'space',
    aspects: ['vigilance'],
    traits: ['fighter', 'vehicle'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'SOR', number: 66 },
        { set: 'SHD', number: 63 },
    ],
});

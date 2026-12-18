// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: fc34205ce50836b8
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
    text: 'Sentinel (Units in this arena can\'t attack your non-Sentinel units or your base.)',
    printings: [
        { set: 'SOR', number: 66 },
        { set: 'SHD', number: 63 },
    ],
});

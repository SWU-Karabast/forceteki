// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 6c7835ddfd522103
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8690895626',
    title: 'Queen Amidala',
    subtitle: 'Retaking Theed',
    translatedTitles: { de: 'Königin Amidala', es: 'Reina Amidala', fr: 'Reine Amidala', it: 'Regina Amidala' },
    type: 'unit',
    unique: true,
    cost: 4,
    power: 4,
    hp: 4,
    arena: 'ground',
    aspects: ['heroism'],
    traits: ['naboo', 'official'],
    keywords: ['restore'],
    text: 'If you control an upgraded base, this unit costs 2 resources less to play.\nRestore 2',
    printings: [
        { set: 'HMW', number: 260 },
    ],
});

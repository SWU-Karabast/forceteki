// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 3645624e82000d34
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0382017405',
    title: 'Captain Rex',
    subtitle: 'Staunch Advocate',
    translatedTitles: { es: 'Capitán Rex', fr: 'Capitaine Rex', it: 'Capitano Rex' },
    type: 'unit',
    unique: true,
    cost: 7,
    power: 7,
    hp: 5,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['clone', 'republic', 'trooper'],
    keywords: ['restore', 'sentinel', 'shielded'],
    text: 'Sentinel\nShielded\nRestore 3',
    printings: [
        { set: 'IC27', number: 41 },
    ],
});

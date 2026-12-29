// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 36678db162321d64
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3666212779',
    title: 'Captain Tarkin',
    subtitle: 'Full Forward Assault',
    translatedTitles: { es: 'Capitán Tarkin', fr: 'Capitaine Tarkin', it: 'Capitano Tarkin' },
    type: 'unit',
    unique: true,
    cost: 3,
    power: 2,
    hp: 5,
    arena: 'ground',
    aspects: ['aggression'],
    traits: ['official', 'republic'],
    keywords: ['overwhelm'],
    text: 'Each friendly Vehicle unit gets +1/+0 and gains Overwhelm. (When attacking an enemy unit, deal excess damage to the opponent\'s base.)',
    printings: [
        { set: 'JTL', number: 161 },
    ],
});

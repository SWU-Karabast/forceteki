// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 1bca854ba65dd592
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8190373087',
    title: 'Gentle Giant',
    translatedTitles: { de: 'Sanfter Riese', es: 'Gigante amable', fr: 'Gentil Géant', it: 'Gigante Gentile' },
    type: 'unit',
    cost: 6,
    power: 2,
    hp: 8,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['wookiee'],
    keywords: ['grit'],
    text: 'Grit (This unit gets +1/+0 for each damage on it.)\nOn Attack: You may heal damage from another unit equal to the damage on this unit.',
    printings: [
        { set: 'SHD', number: 48 },
    ],
});

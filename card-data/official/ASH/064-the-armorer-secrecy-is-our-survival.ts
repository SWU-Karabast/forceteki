// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: e285af71f231d3e4
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4809843947',
    title: 'The Armorer',
    subtitle: 'Secrecy is Our Survival',
    translatedTitles: { de: 'Die Waffenmeisterin', es: 'La Armera', fr: 'L\'Armurière', it: 'Armaiola' },
    type: 'unit',
    unique: true,
    cost: 6,
    power: 5,
    hp: 5,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['mandalorian'],
    keywords: ['shielded'],
    text: 'Shielded (When you play this unit, give a Shield token to her.)\nWhen Played: Give a Shield token to each friendly unit with Shielded (including this one).',
    printings: [
        { set: 'ASH', number: 64 },
    ],
});

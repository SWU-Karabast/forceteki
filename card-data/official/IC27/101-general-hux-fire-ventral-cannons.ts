// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a5a36b8985c08c36
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0237606783',
    title: 'General Hux',
    subtitle: 'Fire Ventral Cannons!',
    translatedTitles: { fr: 'Général Hux', it: 'Generale Hux' },
    type: 'unit',
    unique: true,
    cost: 3,
    power: 3,
    hp: 4,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['first order', 'official'],
    keywords: ['overwhelm'],
    text: 'Overwhelm (When attacking an enemy unit, deal excess damage to the opponent\'s base.)\nEach other friendly First Order unit gets +1/+0 and gains Overwhelm.',
    printings: [
        { set: 'IC27', number: 101 },
    ],
});

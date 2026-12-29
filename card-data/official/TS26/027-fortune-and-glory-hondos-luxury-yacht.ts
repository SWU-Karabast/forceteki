// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 2086ee7f918207b8
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3634566382',
    title: 'Fortune and Glory',
    subtitle: 'Hondo\'s Luxury Yacht',
    translatedTitles: { es: 'Fortuna y Gloria', fr: 'Fortune et Gloire' },
    type: 'unit',
    unique: true,
    cost: 4,
    power: 3,
    hp: 5,
    arena: 'space',
    aspects: ['command', 'cunning'],
    traits: ['transport', 'underworld', 'vehicle'],
    keywords: ['bounty'],
    text: 'When Played: This unit captures a non‑leader unit.\nBounty — A friendly unit captures a non‑leader unit. (When this unit is defeated or captured, your opponent collects its bounty.)',
    printings: [
        { set: 'TS26', number: 27 },
    ],
});

// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 2d9a83b85c861e40
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8142386948',
    title: 'Razor Crest',
    subtitle: 'Reliable Gunship',
    type: 'unit',
    unique: true,
    cost: 4,
    power: 3,
    hp: 4,
    arena: 'space',
    aspects: ['heroism', 'vigilance'],
    traits: ['mandalorian', 'transport', 'vehicle'],
    keywords: ['restore'],
    text: 'Restore 2 (When this unit attacks, heal 2 damage from your base.)\n\nWhen Played: You may return an upgrade from your discard pile to your hand.',
    printings: [
        { set: 'SHD', number: 44 },
    ],
});

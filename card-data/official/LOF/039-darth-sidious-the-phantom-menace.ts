// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 1b1edede3d4c93df
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6797297267',
    title: 'Darth Sidious',
    subtitle: 'The Phantom Menace',
    translatedTitles: { fr: 'Dark Sidious' },
    type: 'unit',
    unique: true,
    cost: 8,
    power: 6,
    hp: 8,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['force', 'separatist', 'sith'],
    keywords: ['restore'],
    text: 'Restore 2 (When this unit attacks, heal 2 damage from your base.)\nWhen Played: You may use the Force. If you do, defeat each non-Sith unit with 3 or less remaining HP.',
    printings: [
        { set: 'LOF', number: 39 },
    ],
});

// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 463a30a411327632
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4502531237',
    title: 'Darth Sidious',
    subtitle: 'Move Against the Jedi',
    translatedTitles: { fr: 'Dark Sidious' },
    type: 'unit',
    unique: true,
    cost: 7,
    power: 5,
    hp: 8,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['force', 'separatist', 'sith'],
    keywords: ['restore'],
    text: 'Restore 3 (When this unit attacks, heal 3 damage from your base.)\nWhen you heal damage from your base: Deal that much damage to an enemy unit.',
    printings: [
        { set: 'IC27', number: 26 },
    ],
});

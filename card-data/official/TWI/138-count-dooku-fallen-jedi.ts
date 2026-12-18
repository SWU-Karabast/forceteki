// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 3f1b420502b43afc
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8655450523',
    title: 'Count Dooku',
    subtitle: 'Fallen Jedi',
    type: 'unit',
    unique: true,
    cost: 8,
    power: 6,
    hp: 6,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['force', 'separatist', 'sith'],
    keywords: ['exploit', 'overwhelm'],
    text: 'Exploit 2\nOverwhelm\nWhen Played: For each unit you exploited while playing this card, you may deal damage to an enemy unit equal to the power of the exploited unit.',
    printings: [
        { set: 'TWI', number: 138 },
    ],
});

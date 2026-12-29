// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 8df1a84f157c2c8a
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8655450523',
    title: 'Count Dooku',
    subtitle: 'Fallen Jedi',
    translatedTitles: { es: 'Conde Dooku', fr: 'Comte Dooku', it: 'Conte Dooku' },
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

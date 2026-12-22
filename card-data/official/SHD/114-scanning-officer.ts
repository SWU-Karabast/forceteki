// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: ee0a13f03db2d7bc
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0505904136',
    title: 'Scanning Officer',
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 3,
    arena: 'ground',
    aspects: ['command'],
    traits: ['imperial', 'official'],
    keywords: ['smuggle'],
    text: 'When Played: Reveal 3 enemy resources. Defeat each resource with the Smuggle keyword revealed this way. For each resource defeated this way, its controller puts the top card of their deck into play as a resource.',
    printings: [
        { set: 'SHD', number: 114 },
    ],
});

// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 18ab82645ddc4d55
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3148212344',
    title: 'Admiral Yularen',
    subtitle: 'Fleet Coordinator',
    type: 'unit',
    unique: true,
    cost: 3,
    power: 1,
    hp: 5,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['official', 'republic'],
    keywords: ['grit', 'restore', 'sentinel', 'shielded'],
    text: 'When Played: Choose Grit, Restore 1, Sentinel, or Shielded. While this unit is in play, each friendly Vehicle unit gains the chosen keyword.',
    printings: [
        { set: 'JTL', number: 47 },
    ],
});

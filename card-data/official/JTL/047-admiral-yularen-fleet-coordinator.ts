// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 7e3e1314c61c3b66
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3148212344',
    title: 'Admiral Yularen',
    subtitle: 'Fleet Coordinator',
    translatedTitles: { es: 'Almirante Yularen', fr: 'Amiral Yularen', it: 'Ammiraglio Yularen' },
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

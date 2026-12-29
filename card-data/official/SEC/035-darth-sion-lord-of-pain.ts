// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: c1476b775ab5b18f
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3182035434',
    title: 'Darth Sion',
    subtitle: 'Lord of Pain',
    translatedTitles: { fr: 'Dark Sion' },
    type: 'unit',
    unique: true,
    cost: 5,
    power: 5,
    hp: 5,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['force', 'sith'],
    keywords: [],
    text: 'When Played: Give an Experience token to this unit for each enemy unit that was defeated this phase.\nWhen Defeated: If this unit had 7 or more power, return him to his owner\'s hand.',
    printings: [
        { set: 'SEC', number: 35 },
    ],
});

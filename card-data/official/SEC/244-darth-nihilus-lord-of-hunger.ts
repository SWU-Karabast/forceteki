// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: ba299e93d5d7bd79
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6372477584',
    title: 'Darth Nihilus',
    subtitle: 'Lord of Hunger',
    translatedTitles: { fr: 'Dark Nihilus' },
    type: 'unit',
    unique: true,
    cost: 7,
    power: 6,
    hp: 6,
    arena: 'ground',
    aspects: ['villainy'],
    traits: ['force', 'sith'],
    keywords: [],
    text: 'When Played/On Attack: Deal 3 damage to the unit with the least remaining HP among other units. (If multiple units are tied, choose one.). If it\'s a non-Vehicle unit, give an Experience token to this unit.',
    printings: [
        { set: 'SEC', number: 244 },
    ],
});

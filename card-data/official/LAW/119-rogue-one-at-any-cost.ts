// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 1cc886d5eacd45a8
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6685110508',
    title: 'Rogue One',
    subtitle: 'At Any Cost',
    translatedTitles: { it: 'Rogue Uno' },
    type: 'unit',
    unique: true,
    cost: 3,
    power: 3,
    hp: 3,
    arena: 'space',
    aspects: ['vigilance'],
    traits: ['rebel', 'transport', 'vehicle'],
    keywords: [],
    text: 'When a friendly unit is defeated: Look at the top 2 cards of your deck. Put any number of them on the bottom of your deck and the rest on top in any order.',
    printings: [
        { set: 'LAW', number: 119 },
    ],
});

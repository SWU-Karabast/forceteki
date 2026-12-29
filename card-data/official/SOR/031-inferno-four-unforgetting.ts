// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 23c3fad3b5145ddd
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9133080458',
    title: 'Inferno Four',
    subtitle: 'Unforgetting',
    translatedTitles: { de: 'Inferno Vier', es: 'Infernal Cuatro', fr: 'Inferno Quatre', it: 'Inferno Quattro' },
    type: 'unit',
    unique: true,
    cost: 2,
    power: 2,
    hp: 3,
    arena: 'space',
    aspects: ['vigilance', 'villainy'],
    traits: ['fighter', 'imperial', 'vehicle'],
    keywords: [],
    text: 'When Played/When Defeated: Look at the top 2 cards of your deck. Put any number of them on the bottom of your deck and the rest on top in any order.',
    printings: [
        { set: 'SOR', number: 31 },
    ],
});

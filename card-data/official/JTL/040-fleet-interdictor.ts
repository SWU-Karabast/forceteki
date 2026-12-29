// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 5e5c2bf4fb778fe9
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0235116526',
    title: 'Fleet Interdictor',
    type: 'unit',
    cost: 7,
    power: 6,
    hp: 6,
    arena: 'space',
    aspects: ['vigilance', 'villainy'],
    traits: ['capital ship', 'imperial', 'vehicle'],
    keywords: ['sentinel'],
    text: 'Sentinel (Units in this arena can\'t attack your non-Sentinel units or your base.)\nWhen Defeated: You may defeat a space unit that costs 3 or less.',
    printings: [
        { set: 'JTL', number: 40 },
    ],
});

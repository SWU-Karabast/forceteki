// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 85ebec533b6a28f5
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1462779761',
    title: 'Mythosaur',
    subtitle: 'Folklore Awakened',
    translatedTitles: { de: 'Mythosaurier', es: 'Mitosaurio', fr: 'Mythosaure', it: 'Mitosauro' },
    type: 'unit',
    unique: true,
    cost: 9,
    power: 10,
    hp: 10,
    arena: 'ground',
    aspects: ['vigilance'],
    traits: ['creature', 'mandalorian'],
    keywords: ['shielded'],
    text: 'Shielded\nFriendly upgraded units can\'t be exhausted or returned to hand by enemy card abilities.\nFriendly leaders gain the Mandalorian trait.',
    printings: [
        { set: 'LOF', number: 73 },
    ],
});

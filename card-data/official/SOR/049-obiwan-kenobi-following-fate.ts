// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a2fc1c9e6725f8d2
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4786320542',
    title: 'Obi-Wan Kenobi',
    subtitle: 'Following Fate',
    type: 'unit',
    unique: true,
    cost: 6,
    power: 4,
    hp: 6,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['force', 'jedi'],
    keywords: ['sentinel'],
    text: 'Sentinel (Units in this arena can\'t attack your non-Sentinel units or your base.)\n\nWhen Defeated: Give 2 Experience tokens to another friendly unit. If it\'s a Force unit, draw a card.',
    printings: [
        { set: 'SOR', number: 49 },
    ],
});

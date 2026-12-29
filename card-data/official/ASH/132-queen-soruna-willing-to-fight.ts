// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 23c4aa0b4670c8c7
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2299349302',
    title: 'Queen Soruna',
    subtitle: 'Willing to Fight',
    translatedTitles: { de: 'Königin Soruna', es: 'Reina Soruna', fr: 'Reine Soruna', it: 'Regina Soruna' },
    type: 'unit',
    unique: true,
    cost: 6,
    power: 5,
    hp: 7,
    arena: 'ground',
    aspects: ['command'],
    traits: ['naboo', 'official'],
    keywords: [],
    text: 'When Played/On Attack: You may reveal a unit from your hand. If you do, deal 3 damage to a unit with the same cost as the revealed unit.',
    printings: [
        { set: 'ASH', number: 132 },
    ],
});

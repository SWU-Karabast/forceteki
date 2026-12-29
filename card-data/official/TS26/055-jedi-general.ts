// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: ed39f81f395b3b59
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5760795689',
    title: 'Jedi General',
    translatedTitles: { de: 'Jedi-General', es: 'General jedi', fr: 'Général Jedi', it: 'Generale Jedi' },
    type: 'unit',
    cost: 5,
    power: 2,
    hp: 3,
    arena: 'ground',
    aspects: ['command'],
    traits: ['force', 'jedi', 'republic'],
    keywords: ['ambush'],
    text: 'Ambush\nWhen Played: For each Republic leader you control (as a leader or unit), create a Clone Trooper token and give an Experience token to it.',
    printings: [
        { set: 'TS26', number: 55 },
    ],
});

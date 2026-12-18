// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 1c00cbb830690dce
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6150462824',
    title: 'Qui-Gon Jinn',
    subtitle: 'Unwavering Belief',
    type: 'unit',
    unique: true,
    cost: 5,
    power: 5,
    hp: 5,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['force', 'jedi', 'republic'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)\nWhen Played: Give another friendly unit +2/+2 for this phase.',
    printings: [
        { set: 'IC27', number: 79 },
    ],
});

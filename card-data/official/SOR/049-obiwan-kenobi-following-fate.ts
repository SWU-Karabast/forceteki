// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 04dfdc1e96f05572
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
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)\nWhen Defeated: Give 2 Experience tokens to another friendly unit. If it\'s a Force unit, draw a card.',
    printings: [
        { set: 'SOR', number: 49 },
    ],
});

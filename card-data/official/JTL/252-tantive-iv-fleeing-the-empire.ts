// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a703466ca2d75e8c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6854247423',
    title: 'Tantive IV',
    subtitle: 'Fleeing the Empire',
    type: 'unit',
    unique: true,
    cost: 7,
    power: 5,
    hp: 7,
    arena: 'space',
    aspects: ['heroism'],
    traits: ['capital ship', 'rebel', 'vehicle'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)\nWhen Played: Create an X-Wing token.',
    printings: [
        { set: 'JTL', number: 252 },
    ],
});

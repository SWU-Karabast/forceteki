// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 03dd56108da776f9
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0617956264',
    title: 'Droid Laser Turret',
    type: 'unit',
    cost: 3,
    power: 2,
    hp: 1,
    arena: 'ground',
    aspects: ['vigilance'],
    traits: ['droid'],
    keywords: ['sentinel', 'shielded'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)\nShielded (When you play this unit, give a Shield token to it.)',
    printings: [
        { set: 'LAW', number: 118 },
    ],
});

// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 6d298fff68642cf4
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0617956264',
    title: 'Droid Laser Turret',
    translatedTitles: { de: 'Droiden-Lasergeschütz', es: 'Torreta láser droide', fr: 'Tourelle Laser Droïde', it: 'Droide Torretta Laser' },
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

// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f81a8b72111480bd
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8228196561',
    title: 'Clan Saxon Gauntlet',
    translatedTitles: { de: 'Gauntlet vom Clan Saxon', es: 'Guantelete del clan Saxon', fr: 'Gauntlet du Clan Saxon', it: 'Gauntlet del Clan Saxon' },
    type: 'unit',
    cost: 6,
    power: 4,
    hp: 5,
    arena: 'space',
    aspects: ['vigilance', 'villainy'],
    traits: ['mandalorian', 'transport', 'vehicle'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)\nOn Defense: You may give an Experience token to a unit (before damage is dealt)',
    printings: [
        { set: 'SHD', number: 35 },
    ],
});

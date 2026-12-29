// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 7298e39a7d49987d
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1503633301',
    title: 'Survivors\' Gauntlet',
    translatedTitles: { de: 'Gauntlet der Überlebenden', es: 'Guantelete de los supervivientes', fr: 'Gauntlet des Survivants', it: 'Gauntlet dei Sopravvissuti' },
    type: 'unit',
    cost: 5,
    power: 4,
    hp: 6,
    arena: 'space',
    aspects: ['vigilance'],
    traits: ['mandalorian', 'transport', 'vehicle'],
    keywords: [],
    text: 'When Played/On Attack: You may attach an upgrade on a unit to another eligible unit controlled by the same player.',
    printings: [
        { set: 'SHD', number: 64 },
    ],
});
